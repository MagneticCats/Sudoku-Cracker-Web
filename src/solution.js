// What the solution screen shows, kept separate from how it looks.
// Each function returns a new state instead of changing the one it is given.

import { solve } from "./solver.js";

export function newSolution(puzzle) {
  const { solved, grid } = solve(puzzle);
  return {
    puzzle,
    solvable: solved,
    grid: solved ? grid : puzzle,
    revealed: [], // The cells the user has uncovered as hints
    showAll: false,
  };
}

const isKnown = (state, cell) => state.puzzle[cell] !== 0 || state.revealed.includes(cell);

export const isShown = (state, cell) => isKnown(state, cell) || (state.solvable && state.showAll);

export const allRevealed = (state) => state.puzzle.every((_, cell) => isKnown(state, cell));

export function reveal(state, cell) {
  if (!state.solvable || isShown(state, cell)) return state;
  const next = { ...state, revealed: [...state.revealed, cell] };
  return { ...next, showAll: allRevealed(next) };
}

// Switches between hints and the full solution. Once every cell is revealed there are no hints left.
export function toggleMode(state) {
  if (!state.solvable || allRevealed(state)) return state;
  return { ...state, showAll: !state.showAll };
}
