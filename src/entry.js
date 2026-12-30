// What happens as the user enters a sudoku, kept separate from how it looks on screen.
// Each function returns a new state instead of changing the one it is given.

import { DIGITS, fits } from "./rules.js";

export const newEntry = (grid = Array(81).fill(0)) => ({ grid, selected: null });

export const optionsFor = (grid, cell) => DIGITS.filter((digit) => fits(grid, cell, digit));

export const countEntries = (grid) => grid.filter((digit) => digit !== 0).length;

export const select = (state, cell) => ({ ...state, selected: cell });

export function choose(state, digit) {
  if (state.selected === null || !fits(state.grid, state.selected, digit)) return state;
  return { ...state, grid: state.grid.with(state.selected, digit) };
}

export function clear(state) {
  if (state.selected === null) return state;
  return { ...state, grid: state.grid.with(state.selected, 0) };
}

// The cell an arrow key leads to. Stops at the edges of the grid.
export function move(cell, key) {
  const row = Math.floor(cell / 9);
  const column = cell % 9;
  switch (key) {
    case "ArrowUp": return row > 0 ? cell - 9 : cell;
    case "ArrowDown": return row < 8 ? cell + 9 : cell;
    case "ArrowLeft": return column > 0 ? cell - 1 : cell;
    case "ArrowRight": return column < 8 ? cell + 1 : cell;
    default: return cell;
  }
}
