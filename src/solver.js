// Solves sudokus. A grid is an array of 81 numbers, row by row, with 0 for an empty cell.

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// The 27 groups of nine cells that must each hold 1-9: the rows, columns and 3x3 boxes.
const GROUPS = [];
for (const i of DIGITS.keys()) {
  GROUPS.push(
    DIGITS.map((_, j) => i * 9 + j),
    DIGITS.map((_, j) => j * 9 + i),
    DIGITS.map((_, j) => (Math.floor(i / 3) * 3 + Math.floor(j / 3)) * 9 + (i % 3) * 3 + (j % 3)),
  );
}

// For each cell, the 20 others that can't share its value.
const PEERS = Array.from({ length: 81 }, (_, cell) => {
  const related = new Set(GROUPS.filter((group) => group.includes(cell)).flat());
  related.delete(cell);
  return [...related];
});

const fits = (grid, cell, digit) => PEERS[cell].every((peer) => grid[peer] !== digit);

// Finds the empty spot with the fewest possible moves, so we guess as little as possible.
// Returns those moves: none means a dead end, and null means the grid is full.
function fewestMoves(grid) {
  let best = null;

  // Which digits could go in this cell?
  for (let cell = 0; cell < 81; cell++) {
    if (grid[cell] !== 0) continue;
    const moves = DIGITS.filter((digit) => fits(grid, cell, digit)).map((digit) => ({ cell, digit }));
    if (best === null || moves.length < best.length) best = moves;
    if (best.length === 0) return best;
  }
  if (best === null || best.length === 1) return best;

  // Which cells could hold this digit in this row, column or box?
  for (const group of GROUPS) {
    for (const digit of DIGITS) {
      if (group.some((cell) => grid[cell] === digit)) continue;
      const moves = group
        .filter((cell) => grid[cell] === 0 && fits(grid, cell, digit))
        .map((cell) => ({ cell, digit }));
      if (moves.length < best.length) best = moves;
      if (best.length === 0) return best;
    }
  }
  return best;
}

// Tries each move in turn, undoing it if it leads nowhere. Fills in the grid it is given.
function fill(grid) {
  const moves = fewestMoves(grid);
  if (moves === null) return true;
  for (const { cell, digit } of moves) {
    grid[cell] = digit;
    if (fill(grid)) return true;
    grid[cell] = 0;
  }
  return false;
}

// Returns { solved: true, grid } or { solved: false, grid: null }. The puzzle passed in is not changed.
// If a puzzle has several solutions, this returns the first one found.
export function solve(puzzle) {
  const grid = [...puzzle];
  const hasClash = grid.some((digit, cell) => digit !== 0 && !fits(grid, cell, digit));
  if (hasClash || !fill(grid)) return { solved: false, grid: null };
  return { solved: true, grid };
}
