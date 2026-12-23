// End-to-end smoke test: runs index.js with a minimal DOM stub, generates a
// puzzle, then independently verifies the rendered output:
//   1. Correct number of cells/squares for the chosen block size.
//   2. Clues obey row/column/block constraints.
//   3. The puzzle has exactly one solution (independent solver in this test).
// Usage: node test.mjs [blockSize]

import { readFileSync } from "fs";

const blockSize = Number(process.argv[2] || 3);
const total = blockSize * blockSize;

const makeEl = () => ({
	className: "",
	children: [],
	dataset: {},
	value: "",
	textContent: "",
	disabled: false,
	checked: false,
	style: { setProperty() {} },
	classList: {
		add(...c) { for (const x of c) this; },
		remove() {},
		toggle() {},
		contains() { return false; },
	},
	setAttribute() {},
	appendChild(child) { this.children.push(child); },
	addEventListener() {},
});

const els = {};
for (const id of ["sudoku", "status", "size", "visible", "hints", "new-puzzle", "print-mode-button", "printToolbar", "print", "back-to-editor"]) {
	els[id] = makeEl();
}
els.size.value = String(blockSize);
els.visible.value = "0.5";

global.document = {
	getElementById: id => els[id],
	createElement: () => makeEl(),
};

const src = readFileSync("index.js", "utf8");
eval(src);

const assert = (cond, msg) => { if (!cond) { console.error("FAIL:", msg); process.exit(1); } };

// Wait for async generation to finish (poll, up to 60s).
for (let i = 0; i < 600 && els.sudoku.children.length === 0; i++) {
	await new Promise(r => setTimeout(r, 100));
}
assert(els.sudoku.children.length > 0, `generation did not finish: ${els.status.textContent}`);

// --- Verify structure ---------------------------------------------------------

const cells = els.sudoku.children;

assert(cells.length === total, `expected ${total} cells, got ${cells.length}`);

// Reconstruct the clue grid in position order:
// cell k = br*blockSize+bc; inside a cell, squares iterate sr then sc.
const grid = new Uint8Array(total * total);
let clueCount = 0;
let editableCount = 0;
for (let br = 0; br < blockSize; br++) {
	for (let bc = 0; bc < blockSize; bc++) {
		const cell = cells[br * blockSize + bc];
		assert(cell.children.length === total, "cell should contain blockSize^2 squares");
		for (let sr = 0; sr < blockSize; sr++) {
			for (let sc = 0; sc < blockSize; sc++) {
				const sq = cell.children[sr * blockSize + sc];
				const p = (br * blockSize + sr) * total + (bc * blockSize + sc);
				if (sq.className === "square clue") {
					clueCount++;
					const ch = sq.textContent;
					grid[p] = ch >= "1" && ch <= "9" ? ch.charCodeAt(0) - 48 : ch.charCodeAt(0) - 87;
					assert(grid[p] >= 1 && grid[p] <= total, `clue value out of range: ${JSON.stringify(ch)}`);
				} else {
					editableCount++;
				}
			}
		}
	}
}
assert(clueCount + editableCount === total * total, "clue + editable counts");
console.log(`blockSize=${blockSize}: ${clueCount} clues, ${editableCount} editable squares`);

// --- Verify clue constraints ----------------------------------------------------

const blockOf = (r, c) => ((r / blockSize) | 0) * blockSize + ((c / blockSize) | 0);
for (let p = 0; p < total * total; p++) {
	const v = grid[p];
	if (!v) continue;
	const r = (p / total) | 0, c = p % total;
	for (let q = 0; q < total * total; q++) {
		if (q === p || !grid[q]) continue;
		const r2 = (q / total) | 0, c2 = q % total;
		const same = r === r2 || c === c2 || blockOf(r, c) === blockOf(r2, c2);
		assert(!same || grid[q] !== v, `clue conflict at ${p}/${q} (value ${v})`);
	}
}
console.log("clue constraints OK");

// --- Independent solver: exactly one solution -----------------------------------

function countSolutions(limit) {
	const g = grid.slice();
	const rm = new Uint32Array(total), cm = new Uint32Array(total), bm = new Uint32Array(total);
	const full = ((1 << (total + 1)) - 1) & ~1; // values are 1-indexed
	let count = 0;
	const bOf = (r, c) => ((r / blockSize) | 0) * blockSize + ((c / blockSize) | 0);
	for (let p = 0; p < total * total; p++) {
		if (g[p]) {
			const bit = 1 << g[p];
			rm[(p / total) | 0] |= bit; cm[p % total] |= bit; bm[bOf((p / total) | 0, p % total)] |= bit;
		}
	}
	function bt() {
		if (count >= limit) return;
		let best = -1, bestAvail = 0, bestCnt = Infinity;
		for (let p = 0; p < total * total; p++) {
			if (g[p]) continue;
			const r = (p / total) | 0, c = p % total;
			const avail = ~rm[r] & ~cm[c] & ~bm[bOf(r, c)] & full;
			if (!avail) return;
			let n = 0; for (let x = avail; x; x &= x - 1) n++;
			if (n < bestCnt) { bestCnt = n; best = p; bestAvail = avail; if (n === 1) break; }
		}
		if (best === -1) { count++; return; }
		const r = (best / total) | 0, c = best % total, b = bOf(r, c);
		for (let v = 1; v <= total; v++) {
			if (!(bestAvail & (1 << v))) continue;
			const bit = 1 << v;
			g[best] = v; rm[r] |= bit; cm[c] |= bit; bm[b] |= bit;
			bt();
			g[best] = 0; rm[r] &= ~bit; cm[c] &= ~bit; bm[b] &= ~bit;
			if (count >= limit) return;
		}
	}
	bt();
	return count;
}

const solutions = countSolutions(2);
assert(solutions === 1, `expected exactly 1 solution, found ${solutions}`);
console.log("unique solution verified ✓");
console.log("ALL CHECKS PASSED");
process.exit(0);