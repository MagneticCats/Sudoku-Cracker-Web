import { allRevealed, isShown, newSolution, reveal, toggleMode } from "../src/solution.js";
import { checkEqual, test } from "./testing.js";

const parse = (text) => [...text].map(Number);
const PUZZLE = parse("530070000600195000098000060800060003400803001700020006060000280000419005000080079");
const IMPOSSIBLE = parse("55" + "0".repeat(79));
const shownCount = (state) => PUZZLE.filter((_, cell) => isShown(state, cell)).length;

test("opens in hints mode, showing only the user's numbers", () => {
  const state = newSolution(PUZZLE);
  checkEqual([state.solvable, state.showAll], [true, false]);
  checkEqual(PUZZLE.map((_, cell) => isShown(state, cell)), PUZZLE.map((digit) => digit !== 0));
});

test("revealing a cell shows just that cell", () => {
  const state = reveal(newSolution(PUZZLE), 2);
  checkEqual([isShown(state, 2), state.grid[2]], [true, 4]);
  checkEqual(shownCount(state), 31);
});

test("switching to the solution shows every cell", () =>
  checkEqual(shownCount(toggleMode(newSolution(PUZZLE))), 81));

test("switching back to hints keeps the cells already revealed", () => {
  const state = toggleMode(toggleMode(reveal(newSolution(PUZZLE), 2)));
  checkEqual([state.showAll, isShown(state, 2), shownCount(state)], [false, true, 31]);
});

test("tapping cells while the solution is showing doesn't use up hints", () =>
  checkEqual(shownCount(toggleMode(reveal(toggleMode(newSolution(PUZZLE)), 2))), 30));

test("revealing the last cell changes to the solution, and it stays there", () => {
  const empty = [...PUZZLE.keys()].filter((cell) => PUZZLE[cell] === 0);
  const last = empty.pop();
  let state = empty.reduce(reveal, newSolution(PUZZLE));
  checkEqual([allRevealed(state), state.showAll], [false, false]);
  state = reveal(state, last);
  checkEqual([allRevealed(state), state.showAll], [true, true]);
  checkEqual(toggleMode(state).showAll, true);
});

test("an impossible sudoku shows only the user's numbers, whatever is tapped", () => {
  const state = toggleMode(reveal(newSolution(IMPOSSIBLE), 40));
  checkEqual([state.solvable, shownCount(state)], [false, 2]);
  checkEqual(state.grid, IMPOSSIBLE);
});
