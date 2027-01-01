// The rules of sudoku. A grid is an array of 81 numbers, row by row, with 0 for an empty cell.

export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// The 27 groups of nine cells that must each hold 1-9: the rows, columns and 3x3 boxes.
export const GROUPS = [];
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

// Can this digit go here without repeating in the row, column or box?
export const fits = (grid, cell, digit) => PEERS[cell].every((peer) => grid[peer] !== digit);

// Is this 81 cells, each 0 to 9, with nothing repeated in a row, column or box?
// It may still have no solution. Used to check anything that comes from outside the app.
export const isLegalGrid = (grid) =>
  Array.isArray(grid) && grid.length === 81
  && grid.every((digit) => Number.isInteger(digit) && digit >= 0 && digit <= 9)
  && grid.every((digit, cell) => digit === 0 || fits(grid, cell, digit));
