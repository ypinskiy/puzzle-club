"use strict";

// ---------------------------------------------------------------------------
// Sudoku generator
//
// Model-based design: the board lives in typed-array state (solution, clues,
// user input) and the DOM is rendered from it. Generation uses randomized
// backtracking with an MRV (minimum remaining values) heuristic, and clues
// are removed one at a time only while the puzzle keeps a unique solution.
// ---------------------------------------------------------------------------

const state = {
	blockSize: 3,    // dimension of each block; grid is (blockSize^2) x (blockSize^2)
	total: 9,        // grid dimension
	solution: null,  // Uint8Array[total^2], values 1..total
	clues: null,     // Uint8Array[total^2], nonzero = given clue (its value)
	user: null,      // Uint8Array[total^2], user-entered values, 0 = empty
	revealed: false,
	elements: null,  // Map<position, HTMLInputElement> for editable squares
	generating: false,
	hasPuzzle: false,
};

const sudokuEl = document.getElementById("sudoku");
const statusEl = document.getElementById("status");
const sizeInput = document.getElementById("size");
const visibleInput = document.getElementById("visible");
const hintsInput = document.getElementById("hints");
const newPuzzleBtn = document.getElementById("new-puzzle");
const printModeBtn = document.getElementById("print-mode-button");
const printToolbar = document.getElementById("printToolbar");
const printBtn = document.getElementById("print");
const backToEditorBtn = document.getElementById("back-to-editor");

const MIN_BLOCK_SIZE = 2;
const MAX_BLOCK_SIZE = 5;
const MAX_ATTEMPTS = 10; // safeguard; backtracking makes failure very unlikely

// --- Utilities ---------------------------------------------------------------

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

function shuffle(arr) {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = (Math.random() * (i + 1)) | 0;
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

function popcount(x) {
	let count = 0;
	while (x) {
		x &= x - 1;
		count++;
	}
	return count;
}

function blockOf(row, col, blockSize) {
	return ((row / blockSize) | 0) * blockSize + ((col / blockSize) | 0);
}

function clampNumber(value, min, max, fallback) {
	const n = Number(value);
	if (!Number.isFinite(n)) return fallback;
	return Math.min(max, Math.max(min, n));
}

// Values above 9 are typed as letters: 10 -> "a", 11 -> "b", ...
function formatValue(v) {
	return v <= 9 ? String(v) : String.fromCharCode(87 + v); // 10 -> "a"
}

function parseInputValue(text, total) {
	const ch = text.trim().toLowerCase().slice(-1);
	if (!ch) return 0;
	if (ch >= "1" && ch <= "9") {
		const v = ch.charCodeAt(0) - 48;
		return v <= total ? v : 0;
	}
	if (ch >= "a" && ch <= "z") {
		const v = ch.charCodeAt(0) - 87; // "a" -> 10
		return v <= total ? v : 0;
	}
	return 0;
}

// --- Board model ---------------------------------------------------------------

function makeBoard(total, blockSize, grid) {
	return {
		total,
		blockSize,
		grid: grid || new Uint8Array(total * total),
		rowMask: new Uint32Array(total),
		colMask: new Uint32Array(total),
		blkMask: new Uint32Array(total),
	};
}

function rebuildMasks(board) {
	const { total, grid, rowMask, colMask, blkMask, blockSize } = board;
	rowMask.fill(0);
	colMask.fill(0);
	blkMask.fill(0);
	for (let p = 0; p < total * total; p++) {
		if (grid[p]) setMaskBit(board, p, grid[p]);
	}
}

function setMaskBit(board, p, v) {
	const bit = 1 << v;
	const r = (p / board.total) | 0;
	const c = p % board.total;
	board.rowMask[r] |= bit;
	board.colMask[c] |= bit;
	board.blkMask[blockOf(r, c, board.blockSize)] |= bit;
}

function clearMaskBit(board, p, v) {
	const bit = ~(1 << v);
	const r = (p / board.total) | 0;
	const c = p % board.total;
	board.rowMask[r] &= bit;
	board.colMask[c] &= bit;
	board.blkMask[blockOf(r, c, board.blockSize)] &= bit;
}

// --- Generation ----------------------------------------------------------------

// Fills the board completely using randomized backtracking with MRV.
// Returns true on success (essentially always, thanks to backtracking).
function fillGrid(board) {
	const { total, blockSize, grid, rowMask, colMask, blkMask } = board;
	// Values are 1-indexed, so the candidate mask spans bits 1..total.
	const full = ((1 << (total + 1)) - 1) & ~1;

	function backtrack() {
		// Pick the empty square with the fewest candidates (MRV).
		let best = -1;
		let bestAvail = 0;
		let bestCount = Infinity;
		for (let p = 0; p < total * total; p++) {
			if (grid[p]) continue;
			const r = (p / total) | 0;
			const c = p % total;
			const avail = ~rowMask[r] & ~colMask[c] & ~blkMask[blockOf(r, c, blockSize)] & full;
			if (avail === 0) return false;
			const count = popcount(avail);
			if (count < bestCount) {
				bestCount = count;
				best = p;
				bestAvail = avail;
				if (count === 1) break;
			}
		}
		if (best === -1) return true; // board full

		const candidates = [];
		for (let v = 1; v <= total; v++) {
			if (bestAvail & (1 << v)) candidates.push(v);
		}
		shuffle(candidates);

		const r = (best / total) | 0;
		const c = best % total;
		const b = blockOf(r, c, blockSize);
		for (const v of candidates) {
			const bit = 1 << v;
			grid[best] = v;
			rowMask[r] |= bit;
			colMask[c] |= bit;
			blkMask[b] |= bit;
			if (backtrack()) return true;
			grid[best] = 0;
			rowMask[r] &= ~bit;
			colMask[c] &= ~bit;
			blkMask[b] &= ~bit;
		}
		return false;
	}

	return backtrack();
}

// Counts solutions up to `limit`, stopping early (used for uniqueness checks).
// If `deadline` (a Date.now() timestamp) is exceeded, returns -1 to signal
// "unknown" — callers should treat this conservatively.
function countSolutions(board, limit, deadline) {
	const { total, blockSize, grid, rowMask, colMask, blkMask } = board;
	const full = ((1 << (total + 1)) - 1) & ~1;
	let count = 0;
	let nodes = 0;
	let exceeded = false;

	function backtrack() {
		if (count >= limit || exceeded) return;
		if (++nodes > 256) {
			nodes = 0;
			if (deadline !== undefined && Date.now() > deadline) {
				exceeded = true;
				return;
			}
		}
		let best = -1;
		let bestAvail = 0;
		let bestCount = Infinity;
		for (let p = 0; p < total * total; p++) {
			if (grid[p]) continue;
			const r = (p / total) | 0;
			const c = p % total;
			const avail = ~rowMask[r] & ~colMask[c] & ~blkMask[blockOf(r, c, blockSize)] & full;
			if (avail === 0) return; // dead end
			const cnt = popcount(avail);
			if (cnt < bestCount) {
				bestCount = cnt;
				best = p;
				bestAvail = avail;
				if (cnt === 1) break;
			}
		}
		if (best === -1) {
			count++;
			return;
		}
		const r = (best / total) | 0;
		const c = best % total;
		const b = blockOf(r, c, blockSize);
		for (let v = 1; v <= total; v++) {
			if (!(bestAvail & (1 << v))) continue;
			const bit = 1 << v;
			grid[best] = v;
			rowMask[r] |= bit;
			colMask[c] |= bit;
			blkMask[b] |= bit;
			backtrack();
			grid[best] = 0;
			rowMask[r] &= ~bit;
			colMask[c] &= ~bit;
			blkMask[b] &= ~bit;
			if (count >= limit) return;
		}
	}

	backtrack();
	return exceeded ? -1 : count;
}

// Time budgets (ms). Uniqueness proofs can be exponentially expensive on
// large grids, so clue removal is bounded: if the budget runs out, the puzzle
// simply keeps more clues than requested rather than hanging.
const REMOVAL_PHASE_BUDGET_MS = 4000;
const UNIQUENESS_CHECK_BUDGET_MS = 25;

// Creates a puzzle: a full solution plus a clue set guaranteed to have a
// unique solution. Removes clues (in random order) down to the requested
// visible fraction, restoring any removal that would break uniqueness.
// Yields to the event loop periodically so the UI can show progress.
async function createPuzzle(blockSize, visibleFraction) {
	for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
		const total = blockSize * blockSize;
		const board = makeBoard(total, blockSize);
		if (!fillGrid(board)) continue;

		const solution = board.grid.slice();
		// Own copy so the uniqueness solver can mutate it without corrupting
		// the solution; a nonzero entry here means "still a clue".
		const clueGrid = makeBoard(total, blockSize, solution.slice());
		rebuildMasks(clueGrid);

		const positions = shuffle(Array.from({ length: total * total }, (_, i) => i));
		const targetClues = Math.max(1, Math.round(total * total * visibleFraction));
		let clueCount = total * total;
		const phaseStart = Date.now();

		for (let i = 0; i < positions.length; i++) {
			if (clueCount <= targetClues) break;
			if (Date.now() - phaseStart > REMOVAL_PHASE_BUDGET_MS) break;
			const p = positions[i];
			const v = clueGrid.grid[p];
			clueGrid.grid[p] = 0;
			clearMaskBit(clueGrid, p, v);
			const solutions = countSolutions(clueGrid, 2, Date.now() + UNIQUENESS_CHECK_BUDGET_MS);
			if (solutions === 1) {
				clueCount--;
			} else {
				// Removal broke uniqueness (or the check timed out) — put it back.
				clueGrid.grid[p] = v;
				setMaskBit(clueGrid, p, v);
			}
			if ((i & 15) === 0) await tick();
		}

		return { total, blockSize, solution, clues: clueGrid.grid };
	}
	return null;
}

// --- Rendering --------------------------------------------------------------------

function render() {
	const { total, blockSize, solution, clues, user, revealed, elements } = state;
	sudokuEl.textContent = "";
	sudokuEl.style.setProperty("--block-size", blockSize);
	sudokuEl.style.setProperty("--grid-size", blockSize);
	sudokuEl.style.setProperty(
		"--square-font",
		`${Math.max(9, Math.min(24, Math.floor(((150 * blockSize) / total) * 0.55)))}px`
	);

	const newElements = new Map();

	for (let br = 0; br < blockSize; br++) {
		for (let bc = 0; bc < blockSize; bc++) {
			const cellEl = document.createElement("div");
			cellEl.className = "cell";
			cellEl.setAttribute("role", "group");
			cellEl.setAttribute("aria-label", `Block row ${br + 1}, column ${bc + 1}`);

			for (let sr = 0; sr < blockSize; sr++) {
				for (let sc = 0; sc < blockSize; sc++) {
					const r = br * blockSize + sr;
					const c = bc * blockSize + sc;
					const p = r * total + c;

					if (clues[p]) {
						const sq = document.createElement("div");
						sq.className = "square clue";
						sq.textContent = formatValue(solution[p]);
						cellEl.appendChild(sq);
					} else {
						const input = document.createElement("input");
						input.className = "square editable";
						input.type = "text";
						input.maxLength = 1;
						input.autocomplete = "off";
						input.spellcheck = false;
						input.inputMode = total > 9 ? "text" : "numeric";
						input.setAttribute("aria-label", `Row ${r + 1}, column ${c + 1}`);
						input.dataset.position = p;
						if (user[p]) {
							input.value = formatValue(user[p]);
						} else if (revealed) {
							input.value = formatValue(solution[p]);
							input.classList.add("revealed");
						}
						cellEl.appendChild(input);
						newElements.set(p, input);
					}
				}
			}
			sudokuEl.appendChild(cellEl);
		}
	}

	state.elements = newElements;
	validateInputs();
}

function setStatus(message, isError = false) {
	statusEl.textContent = message;
	statusEl.classList.toggle("error", isError);
	statusEl.setAttribute("role", isError ? "alert" : "status");
	statusEl.setAttribute("aria-live", isError ? "assertive" : "polite");
}

// --- Validation, input handling, win detection --------------------------------------

function displayedValue(p) {
	return state.clues[p] ? state.solution[p] : state.user[p];
}

// Marks user entries that duplicate another value in their row, column, or block.
function validateInputs() {
	const { total, blockSize } = state;
	for (const input of state.elements.values()) {
		input.classList.remove("conflict");
	}

	const groups = new Map();
	const add = (key, p) => {
		if (!groups.has(key)) groups.set(key, []);
		groups.get(key).push(p);
	};

	for (let p = 0; p < total * total; p++) {
		if (!displayedValue(p)) continue;
		const r = (p / total) | 0;
		const c = p % total;
		add(`r${r}`, p);
		add(`c${c}`, p);
		add(`b${blockOf(r, c, blockSize)}`, p);
	}

	for (const positions of groups.values()) {
		const seen = new Map(); // value -> position
		for (const p of positions) {
			const v = displayedValue(p);
			const other = seen.get(v);
			if (other !== undefined) {
				state.elements.get(p)?.classList.add("conflict");
				state.elements.get(other)?.classList.add("conflict");
			} else {
				seen.set(v, p);
			}
		}
	}
}

function checkWin() {
	if (state.revealed) return;
	const solved = [...state.elements.keys()].every(p => state.user[p] === state.solution[p]);
	if (solved) setStatus("Sudoku puzzle solved.");
}

sudokuEl.addEventListener("input", event => {
	const input = event.target;
	if (!input.classList || !input.classList.contains("editable")) return;
	const p = Number(input.dataset.position);

	const value = parseInputValue(input.value, state.total);
	state.user[p] = value;

	if (value) {
		input.classList.remove("revealed");
	} else if (state.revealed) {
		input.value = formatValue(state.solution[p]);
		input.classList.add("revealed");
	} else {
		input.value = "";
	}

	validateInputs();
	checkWin();
});

// Arrow-key navigation between editable squares (skips over clues).
const ARROW_DELTAS = {
	ArrowUp: [-1, 0],
	ArrowDown: [1, 0],
	ArrowLeft: [0, -1],
	ArrowRight: [0, 1],
};

sudokuEl.addEventListener("keydown", event => {
	const input = event.target;
	if (!input.classList || !input.classList.contains("editable")) return;
	const delta = ARROW_DELTAS[event.key];
	if (!delta) return;
	event.preventDefault();

	const { total } = state;
	let r = ((Number(input.dataset.position) / total) | 0) + delta[0];
	let c = (Number(input.dataset.position) % total) + delta[1];
	while (r >= 0 && r < total && c >= 0 && c < total) {
		const el = state.elements.get(r * total + c);
		if (el) {
			el.focus();
			return;
		}
		r += delta[0];
		c += delta[1];
	}
});

hintsInput.addEventListener("change", () => {
	state.revealed = hintsInput.checked;
	render();
	if (!state.revealed) setStatus(setStatusDefault);
});

// --- Lifecycle -----------------------------------------------------------------------

let setStatusDefault = "";

function setControlsDisabled(disabled) {
	sizeInput.disabled = disabled;
	visibleInput.disabled = disabled;
	newPuzzleBtn.disabled = disabled;
	printModeBtn.disabled = disabled || !state.hasPuzzle;
}

function setPrintMode(active) {
	document.body.classList.toggle("print-mode", active);
	printToolbar.hidden = !active;
	printModeBtn.setAttribute("aria-expanded", String(active));

	if (state.elements) {
		for (const input of state.elements.values()) {
			input.readOnly = active;
			input.tabIndex = active ? -1 : 0;
		}
	}

	if (active) {
		window.scrollTo(0, 0);
		printBtn.focus({ preventScroll: true });
	} else {
		printModeBtn.focus({ preventScroll: true });
	}
}

async function startGeneration() {
	if (state.generating) return;
	state.generating = true;

	const blockSize = Math.round(clampNumber(sizeInput.value, MIN_BLOCK_SIZE, MAX_BLOCK_SIZE, 3));
	const visible = clampNumber(visibleInput.value, 0.1, 1, 0.5);
	sizeInput.value = blockSize;
	visibleInput.value = visible;

	setControlsDisabled(true);
	hintsInput.disabled = true;
	setStatus("Generating a Sudoku puzzle…");
	await tick(); // let the status message paint before the (synchronous) work

	const puzzle = await createPuzzle(blockSize, visible);
	if (!puzzle) {
		setStatus("Could not generate a Sudoku puzzle. Please try again.", true);
	} else {
		state.blockSize = puzzle.blockSize;
		state.total = puzzle.total;
		state.solution = puzzle.solution;
		state.clues = puzzle.clues;
		state.user = new Uint8Array(puzzle.total * puzzle.total);
		state.revealed = false;
		state.hasPuzzle = true;
		hintsInput.checked = false;

		let clueCount = 0;
		for (const v of puzzle.clues) if (v) clueCount++;
		const toFill = puzzle.total * puzzle.total - clueCount;
		setStatusDefault = `Ready — ${puzzle.total} × ${puzzle.total} grid, ${toFill} squares to fill.` +
			(puzzle.total > 9 ? " Values above 9 are typed as a–z." : "");
		setStatus(setStatusDefault);
		render();
	}

	setControlsDisabled(false);
	hintsInput.disabled = false;
	state.generating = false;
}

newPuzzleBtn.addEventListener("click", startGeneration);
sizeInput.addEventListener("change", startGeneration);
visibleInput.addEventListener("change", startGeneration);
printModeBtn.addEventListener("click", () => {
	if (!state.hasPuzzle || state.generating) return;
	setPrintMode(true);
});
printBtn.addEventListener("click", () => window.print());
backToEditorBtn.addEventListener("click", () => setPrintMode(false));

startGeneration();