"use strict";

/* ------------------------------------------------------------------ *
 *  Word Search Generator
 *  - Grid size + theme options
 *  - Words placed horizontally, vertically and diagonally
 *  - Words may intersect where they share a letter
 *  - Optional backwards words (all 8 directions)
 * ------------------------------------------------------------------ */

const FORWARD_DIRS = [
  { dr: 0, dc: 1 },   // →  horizontal
  { dr: 1, dc: 0 },   // ↓  vertical
  { dr: 1, dc: 1 },   // ↘  diagonal down-right
  { dr: -1, dc: 1 },  // ↗  diagonal up-right
];

const BACKWARD_DIRS = [
  { dr: 0, dc: -1 },  // ←
  { dr: -1, dc: 0 },  // ↑
  { dr: -1, dc: -1 }, // ↖
  { dr: 1, dc: -1 },  // ↙
];

const MIN_WORD_LEN = 3;
const MAX_ATTEMPTS_PER_WORD = 200;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// ---------------------------------------------------------------------
// DOM references
// ---------------------------------------------------------------------
const gridSizeSel = document.getElementById("grid-size");
const themeSel = document.getElementById("theme");
const backwardsChk = document.getElementById("allow-backwards");
const generateBtn = document.getElementById("generate");
const printModeBtn = document.getElementById("print-mode-button");
const printToolbar = document.getElementById("printToolbar");
const printBtn = document.getElementById("print");
const backToEditorBtn = document.getElementById("back-to-editor");
const gridEl = document.getElementById("grid");
const wordListEl = document.getElementById("word-list");
const wordCountEl = document.getElementById("word-count");
const titleEl = document.getElementById("puzzle-title");
const noWordsEl = document.getElementById("no-words");

let currentPuzzle = null; // { grid, placements: [{word, cells}] }

// ---------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------
function initThemes() {
  const names = Object.keys(WORDLISTS);
  for (const name of names) {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name.charAt(0).toUpperCase() + name.slice(1);
    themeSel.appendChild(opt);
  }
  if (names.includes("mixed")) themeSel.value = "mixed";
}

// ---------------------------------------------------------------------
// Puzzle generation
// ---------------------------------------------------------------------
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickCandidates(themeName, size) {
  const pool = WORDLISTS[themeName] || [];
  const seen = new Set();
  const words = [];
  for (const w of pool) {
    const word = w.toUpperCase();
    if (
      word.length >= MIN_WORD_LEN &&
      word.length <= size &&
      /^[A-Z]+$/.test(word) &&
      !seen.has(word)
    ) {
      seen.add(word);
      words.push(word);
    }
  }
  shuffle(words);
  // Longest words first: they are the hardest to fit, so place them early.
  words.sort((a, b) => b.length - a.length);
  return words;
}

function canPlace(grid, word, row, col, dr, dc, size) {
  const endR = row + dr * (word.length - 1);
  const endC = col + dc * (word.length - 1);
  if (row < 0 || col < 0 || endR < 0 || endC < 0 || endR >= size || endC >= size) {
    return false;
  }
  for (let i = 0; i < word.length; i++) {
    const ch = grid[row + dr * i][col + dc * i];
    if (ch !== null && ch !== word[i]) return false;
  }
  return true;
}

function placeWord(grid, word, row, col, dr, dc) {
  const cells = [];
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    grid[r][c] = word[i];
    cells.push({ r, c });
  }
  return cells;
}

function generatePuzzle(size, themeName, allowBackwards) {
  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  const dirs = allowBackwards
    ? FORWARD_DIRS.concat(BACKWARD_DIRS)
    : FORWARD_DIRS;

  const words = pickCandidates(themeName, size);
  const placements = [];

  for (const word of words) {
    let placed = false;
    for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_WORD && !placed; attempt++) {
      const dir = dirs[Math.floor(Math.random() * dirs.length)];
      const row = Math.floor(Math.random() * size);
      const col = Math.floor(Math.random() * size);
      if (canPlace(grid, word, row, col, dir.dr, dir.dc, size)) {
        const cells = placeWord(grid, word, row, col, dir.dr, dir.dc);
        placements.push({ word, cells });
        placed = true;
      }
    }
    // If a word cannot be placed anywhere, skip it and keep going —
    // later (possibly shorter) words may still fit.
  }

  // Fill the empty spots with random letters.
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === null) {
        grid[r][c] = LETTERS[Math.floor(Math.random() * LETTERS.length)];
      }
    }
  }

  placements.sort((a, b) => a.word.localeCompare(b.word));
  return { grid, placements, size, themeName, allowBackwards };
}

// ---------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------
function renderPuzzle(puzzle) {
  const { grid, size } = puzzle;

  gridEl.innerHTML = "";
  gridEl.style.gridTemplateColumns = `repeat(${size}, var(--cell-size, 2rem))`;
  // Smaller grids get bigger cells; cap total width.
  const cellSize = size <= 10 ? "2.4rem" : size <= 15 ? "1.9rem" : "1.5rem";
  gridEl.style.setProperty("--cell-size", cellSize);
  gridEl.style.fontSize = cellSize;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.textContent = grid[r][c];
      cell.dataset.r = r;
      cell.dataset.c = c;
      gridEl.appendChild(cell);
    }
  }

  wordListEl.innerHTML = "";
  for (const p of puzzle.placements) {
    const li = document.createElement("li");
    li.textContent = p.word;
    li.addEventListener("mouseenter", () => highlightWord(p, true));
    li.addEventListener("mouseleave", () => highlightWord(p, false));
    wordListEl.appendChild(li);
  }

  wordCountEl.textContent = `(${puzzle.placements.length})`;
  noWordsEl.classList.toggle("hidden", puzzle.placements.length > 0);

  const themeLabel = themeSel.options[themeSel.selectedIndex].textContent;
  const themeInSentence = themeLabel.charAt(0).toLowerCase() + themeLabel.slice(1);
  const dirNote = puzzle.allowBackwards ? ", forwards and backwards" : ", forwards only";
  titleEl.textContent =
    `Word search puzzle — ${themeInSentence} theme, ${size} × ${size} grid${dirNote}`;
  titleEl.classList.remove("hidden");
}

function highlightWord(placement, on) {
  for (const { r, c } of placement.cells) {
    const cell = gridEl.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
    if (cell) cell.classList.toggle("highlight", on);
  }
}

// ---------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------
function newPuzzle() {
  const size = parseInt(gridSizeSel.value, 10);
  currentPuzzle = generatePuzzle(
    size,
    themeSel.value,
    backwardsChk.checked
  );
  renderPuzzle(currentPuzzle);
}

function setPrintMode(active) {
  document.body.classList.toggle("print-mode", active);
  printToolbar.hidden = !active;
  printModeBtn.setAttribute("aria-expanded", String(active));
  if (active) {
    window.scrollTo(0, 0);
    printBtn.focus({ preventScroll: true });
  } else {
    printModeBtn.focus({ preventScroll: true });
  }
}

generateBtn.addEventListener("click", newPuzzle);
printModeBtn.addEventListener("click", () => {
  if (!currentPuzzle) return;
  setPrintMode(true);
});
printBtn.addEventListener("click", () => window.print());
backToEditorBtn.addEventListener("click", () => setPrintMode(false));

initThemes();
newPuzzle();