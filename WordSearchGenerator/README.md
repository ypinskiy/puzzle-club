# Word Search Generator

A standalone word search puzzle generator. Just open `index.html` in a browser
(no server or build step required).

## Features

- **Grid size** option: Small (10×10), Medium (15×15), Large (20×20)
- **Theme** option: Animals, Food, Plants, Vehicles, Jobs, Body, Mixed, Common
- Words are placed **horizontally, vertically, and diagonally**
- Words **may intersect** when they share a letter
- Optional **backwards words** ("Allow backwards words" enables all 8
  directions, including reversed placement)
- Grid is filled with as many theme words as fit, then empty spots are filled
  with random letters
- The list of words used in the puzzle is displayed below the grid
  (hover a word to highlight it in the grid)
- **Printer-friendly version** button opens a plain preview with **Print**
  and **Back to editor** controls (controls hidden, plain grid + word list)

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page markup |
| `style.css` | Styles + print stylesheet |
| `app.js` | Puzzle generation & rendering |
| `wordlists.js` | Generated word lists used by the page |
| `dictionary/` | Source dictionaries (WordNet 3.0 archive, Google 10000 frequency list) |
| `tools/extract_wordlists.py` | Regenerates `wordlists.js` / `dictionary/wordlists.json` from the dictionary files |

## Regenerating word lists

```
python tools/extract_wordlists.py
```

Theme lists are extracted by walking the WordNet hyponym tree below seed
words (e.g. everything under *animal*, *food*, *plant*...); the "common"
list comes from the bundled Google 10000 English frequency list.