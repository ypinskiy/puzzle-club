'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const SITE_ROOT = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};

function isInside(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === '' || (
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function sendText(req, res, status, message, extraHeaders = {}) {
  const body = Buffer.from(message);
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders,
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

// Return null when a Range header should be ignored, or { start, end } for a
// single byte range. Invalid and unsatisfiable ranges return { invalid: true }.
function parseRange(header, size) {
  if (!header) return null;

  const value = header.trim();
  // Multipart ranges are not needed by the site; ignoring one is valid HTTP.
  if (value.includes(',')) return null;

  const match = /^bytes=(\d*)-(\d*)$/i.exec(value);
  if (!match || (!match[1] && !match[2])) return { invalid: true };

  let start;
  let end;
  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0 || size === 0) {
      return { invalid: true };
    }
    start = Math.max(size - suffixLength, 0);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start) {
      return { invalid: true };
    }
    end = Math.min(end, size - 1);
  }

  if (start >= size || start < 0) return { invalid: true };
  return { start, end };
}

function createStaticServer(rootDirectory = SITE_ROOT) {
  const root = path.resolve(rootDirectory);
  const realRoot = fs.realpathSync(root);

  return http.createServer(async (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        sendText(req, res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });
        return;
      }

      let url;
      try {
        url = new URL(req.url || '/', 'http://localhost');
      } catch {
        sendText(req, res, 400, 'Bad Request');
        return;
      }

      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        sendText(req, res, 400, 'Bad Request');
        return;
      }

      if (pathname.includes('\0')) {
        sendText(req, res, 400, 'Bad Request');
        return;
      }
      if (!pathname.startsWith('/')) pathname = `/${pathname}`;

      // Dotfiles include repository metadata and local tooling, not site assets.
      if (pathname.split(/[\\/]+/).some(segment => segment.startsWith('.'))) {
        sendText(req, res, 404, 'Not Found');
        return;
      }

      let filePath = path.resolve(root, `.${pathname}`);
      if (!isInside(root, filePath)) {
        sendText(req, res, 403, 'Forbidden');
        return;
      }

      let stat;
      try {
        stat = await fs.promises.stat(filePath);
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
          sendText(req, res, 404, 'Not Found');
        } else if (error.code === 'EACCES') {
          sendText(req, res, 403, 'Forbidden');
        } else {
          sendText(req, res, 500, 'Internal Server Error');
        }
        return;
      }

      if (stat.isDirectory()) {
        // Check the real directory too, so a symlink cannot escape the site.
        const realDirectory = await fs.promises.realpath(filePath);
        if (!isInside(realRoot, realDirectory)) {
          sendText(req, res, 403, 'Forbidden');
          return;
        }
        if (!pathname.endsWith('/')) {
          const location = `${url.pathname}/${url.search}`;
          res.writeHead(308, { Location: location });
          res.end();
          return;
        }
        filePath = path.join(filePath, 'index.html');
        stat = await fs.promises.stat(filePath);
      }

      if (!stat.isFile()) {
        sendText(req, res, 404, 'Not Found');
        return;
      }

      const realPath = await fs.promises.realpath(filePath);
      if (!isInside(realRoot, realPath)) {
        sendText(req, res, 403, 'Forbidden');
        return;
      }
      stat = await fs.promises.stat(realPath);

      const range = parseRange(req.headers.range, stat.size);
      if (range?.invalid) {
        sendText(req, res, 416, 'Range Not Satisfiable', {
          'Content-Range': `bytes */${stat.size}`,
        });
        return;
      }

      const status = range ? 206 : 200;
      const start = range ? range.start : 0;
      const end = range ? range.end : stat.size - 1;
      const headers = {
        'Content-Type': MIME_TYPES[path.extname(realPath).toLowerCase()] || 'application/octet-stream',
        'Content-Length': range ? end - start + 1 : stat.size,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
        'Last-Modified': stat.mtime.toUTCString(),
        'X-Content-Type-Options': 'nosniff',
      };
      if (range) headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;

      res.writeHead(status, headers);
      if (req.method === 'HEAD' || stat.size === 0) {
        res.end();
        return;
      }

      const stream = fs.createReadStream(realPath, { start, end });
      stream.on('error', () => res.destroy());
      stream.pipe(res);
    } catch (error) {
      if (!res.headersSent) {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
          sendText(req, res, 404, 'Not Found');
        } else if (error.code === 'EACCES') {
          sendText(req, res, 403, 'Forbidden');
        } else {
          console.error(error);
          sendText(req, res, 500, 'Internal Server Error');
        }
      } else {
        console.error(error);
        res.destroy();
      }
    }
  });
}

if (require.main === module) {
  const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
  const host = process.env.HOST || '127.0.0.1';
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error('PORT must be an integer between 0 and 65535.');
    process.exit(1);
  }

  const server = createStaticServer();
  server.on('error', error => {
    console.error(`Server error: ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    const address = server.address();
    const displayHost = host === '0.0.0.0' || host === '::' ? 'localhost' : host;
    console.log(`Puzzle Club is running at http://${displayHost}:${address.port}/`);
  });
}

module.exports = { createStaticServer, parseRange };
