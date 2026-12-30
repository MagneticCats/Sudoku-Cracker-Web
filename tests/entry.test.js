import { choose, clear, countEntries, move, newEntry, optionsFor, select } from "../src/entry.js";
import { checkEqual, test } from "./testing.js";

const at = (row, column) => (row - 1) * 9 + (column - 1);
const enter = (state, cell, digit) => choose(select(state, cell), digit);

test("starts with an empty grid and nothing selected", () => {
  const state = newEntry();
  checkEqual(state.grid.length, 81);
  checkEqual(countEntries(state.grid), 0);
  checkEqual(state.selected, null);
});

test("an empty grid allows every number", () =>
  checkEqual(optionsFor(newEntry().grid, 0), [1, 2, 3, 4, 5, 6, 7, 8, 9]));

test("offers only numbers not used in the row, column or box", () => {
  let state = newEntry();
  state = enter(state, at(1, 9), 1); // Same row
  state = enter(state, at(9, 1), 2); // Same column
  state = enter(state, at(2, 2), 3); // Same box
  state = enter(state, at(5, 5), 4); // Unrelated
  checkEqual(optionsFor(state.grid, at(1, 1)), [4, 5, 6, 7, 8, 9]);
});

test("offers nothing when no number fits", () => {
  let state = newEntry();
  for (let digit = 1; digit <= 8; digit++) state = enter(state, at(1, digit + 1), digit);
  state = enter(state, at(5, 1), 9);
  checkEqual(optionsFor(state.grid, at(1, 1)), []);
});

test("choosing a number fills the selected cell and updates the count", () => {
  const state = enter(newEntry(), 40, 7);
  checkEqual(state.grid[40], 7);
  checkEqual(countEntries(state.grid), 1);
});

test("ignores a number that isn't allowed", () => {
  const state = enter(enter(newEntry(), 0, 5), 1, 5);
  checkEqual(state.grid[1], 0);
});

test("ignores a number when no cell is selected", () =>
  checkEqual(countEntries(choose(newEntry(), 5).grid), 0));

test("selecting a filled cell keeps its number, and still offers it", () => {
  const state = select(enter(newEntry(), 0, 5), 0);
  checkEqual(state.grid[0], 5);
  checkEqual(optionsFor(state.grid, 0).includes(5), true);
});

test("a filled cell can be changed to another number", () =>
  checkEqual(enter(enter(newEntry(), 0, 5), 0, 6).grid[0], 6));

test("clearing empties only the selected cell", () => {
  const state = clear(select(enter(enter(newEntry(), 0, 5), 1, 6), 0));
  checkEqual(state.grid.slice(0, 2), [0, 6]);
});

test("arrow keys move one cell and stop at the edges", () => {
  checkEqual(move(at(5, 5), "ArrowUp"), at(4, 5));
  checkEqual(move(at(5, 5), "ArrowDown"), at(6, 5));
  checkEqual(move(at(5, 5), "ArrowLeft"), at(5, 4));
  checkEqual(move(at(5, 5), "ArrowRight"), at(5, 6));
  checkEqual(move(at(1, 1), "ArrowUp"), at(1, 1));
  checkEqual(move(at(1, 1), "ArrowLeft"), at(1, 1));
  checkEqual(move(at(1, 9), "ArrowRight"), at(1, 9));
  checkEqual(move(at(9, 9), "ArrowDown"), at(9, 9));
});
