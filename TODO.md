# Accessibility Improvement TODO

Use this checklist to implement the improvements identified in the WCAG 2.2 AA audit. Re-test each item after implementation; automated axe results alone are not sufficient for puzzle-grid accessibility.

## P0 — Correct barriers and invalid semantics

### 1. Fix Sudoku mobile target sizes and board layout

- [ ] Update `SudokuGenerator/index.css` and, if necessary, `SudokuGenerator/index.js` so grid tracks and inputs do not impose min-content sizes that prevent cells from shrinking.
- [ ] Keep the Sudoku board square at narrow widths, including the 4×4-block (16×16) and 5×5-block (25×25) settings.
- [ ] Ensure every editable square has a target of at least **24×24 CSS pixels**, or provide a scrollable/zoomable alternative that preserves that minimum target size.
- [ ] Test all Sudoku sizes at a 320px viewport and verify that the page itself does not gain horizontal overflow.
- [ ] Add regression coverage for the 16×16 and 25×25 layouts, including target dimensions and board aspect ratio.

### 2. Add keyboard access for Sudoku large grids

- [ ] Implement roving `tabindex` for editable Sudoku squares so the grid has a manageable number of Tab stops.
- [ ] Preserve arrow-key movement between editable squares and ensure focus remains visible.
- [ ] Verify that every editable square remains reachable and that given/clue squares are not incorrectly added to the Tab order.
- [ ] Test keyboard navigation with a 25×25 puzzle.

### 3. Make Sudoku conflicts programmatically identifiable

- [ ] Update `validateInputs()` in `SudokuGenerator/index.js` to set and remove `aria-invalid` on conflicting editable inputs.
- [ ] Associate conflicting inputs with a specific error description using `aria-describedby`; provide visible or screen-reader-only error text rather than relying on `.conflict` styling alone.
- [ ] Announce meaningful conflict changes through an appropriate status or alert region without duplicating announcements.
- [ ] Test duplicate values in a row, column, and block; verify that correcting the value clears the error state and announcement.

### 4. Correct Word Search grid semantics

- [ ] Update `WordSearchGenerator/index.html` and `WordSearchGenerator/app.js` to replace the invalid `role="grid"` structure.
- [ ] Implement a valid semantic pattern, such as a table or a grid with row/rowgroup and gridcell descendants, while preserving the visual layout.
- [ ] If full grid semantics are not practical, remove the invalid grid role and provide an equivalent accessible text alternative.
- [ ] Verify the accessibility tree contains the required row/cell structure and that all puzzle letters remain available to assistive technology.

### 5. Make Word Search highlighting keyboard-operable

- [ ] Replace mouse-only `mouseenter`/`mouseleave` behavior in `WordSearchGenerator/app.js` with a keyboard-accessible interaction.
- [ ] Prefer native buttons for word-list actions, or add focus and Enter/Space handlers with an accessible name that includes the word.
- [ ] Provide equivalent keyboard behavior for clearing or moving the highlight; do not rely on hover alone.
- [ ] Test the complete highlight flow using only a keyboard and confirm that focus remains visible.

## P1 — Improve names, landmarks, and puzzle alternatives

### 6. Fix home-card accessible names

- [ ] Update the three card links in `index.html` to remove the overriding `aria-label` values or ensure their accessible names contain all relevant visible text.
- [ ] Preserve the existing link destinations and card layout.
- [ ] Confirm that axe no longer reports `label-content-name-mismatch` for the home cards.

### 7. Add landmarks and skip navigation

- [ ] Add a `<main>` landmark to `CrosswordGenerator/index.html`, covering the editor and print-mode content as appropriate.
- [ ] Move the Word Search `<h1>` in `WordSearchGenerator/index.html` inside `<main>`.
- [ ] Move or wrap print toolbars in `CrosswordGenerator`, `SudokuGenerator`, and `WordSearchGenerator` so they are within an appropriate landmark.
- [ ] Add a “Skip to main content” link to each generator page, targeting a unique main-content ID; make the target programmatically focusable if needed.
- [ ] Verify that hidden editor content is not exposed while print mode is active and that there is exactly one usable main landmark per page.

### 8. Provide valid puzzle-board semantics and labels

- [ ] Update the Sudoku board in `SudokuGenerator/index.html` and `SudokuGenerator/index.js` to use a valid semantic pattern, such as a table or a properly structured grid.
- [ ] Label both given/clue squares and editable squares with row and column context; do not rely on an `aria-label` on a generic `<div>` alone.
- [ ] Update the Crossword grid in `CrosswordGenerator/index.html` and `CrosswordGenerator/script.js` to use appropriate grid/table semantics or provide a screen-reader-friendly textual alternative.
- [ ] Associate Crossword letters/numbers with their clues where applicable.
- [ ] Inspect the Chrome accessibility tree and test with a screen reader to confirm that the board structure and cell labels are actually exposed.

### 9. Add Word Search live announcements

- [ ] Add a polite status region for puzzle-generation results in `WordSearchGenerator`.
- [ ] Make the “No words could be placed” message in `WordSearchGenerator/index.html:79` an alert or otherwise programmatically announced error.
- [ ] Ensure generation and error messages are announced once, without interfering with keyboard focus.
- [ ] Test both successful generation and the no-words error path with assistive technology.

### 10. Move Crossword instructions out of `title` attributes

- [ ] Replace the essential `title`-only explanations for grid size, time limit, and difficulty in `CrosswordGenerator/index.html:37,45,49` with visible hint text or `aria-describedby` associations.
- [ ] Keep the concise labels and existing form controls intact.
- [ ] Verify that the instructions are available to keyboard and screen-reader users without requiring a mouse hover.

### 11. Preserve a suitable Word Search print-mode heading

- [ ] Update `WordSearchGenerator/index.html` and its print styles so print mode retains a suitable `<h1>` or another valid top-level heading structure.
- [ ] Ensure the visible puzzle title and screen-reader heading hierarchy remain coherent in both editor and print modes.
- [ ] Verify that print mode no longer produces a `page-has-heading-one` accessibility warning.

## Validation and release checks

- [ ] Re-run axe-core for WCAG 2.2 A/AA and applicable best-practice rules on the home page and all three generators in initial, generated-puzzle, and print-mode states.
- [ ] Manually verify the remaining contrast cases that axe could not resolve, including gradient backgrounds, decorative SVG letters, Word Search cells, highlighted words, and Sudoku error states.
- [ ] Perform a manual NVDA or VoiceOver pass over puzzle grids, cell labels, conflict announcements, Word Search keyboard highlighting, landmarks, and live messages.
- [ ] Re-test keyboard operation, 320px layouts, 200% text resizing, browser zoom/reflow, forced colors, reduced motion, and print-mode focus return.
- [ ] Document any remaining automated “incomplete” results and the manual evidence used to resolve them.
