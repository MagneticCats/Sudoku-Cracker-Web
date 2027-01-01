// Connects the solution screen to the solution logic (solution.js).

import { createGrid } from "./grid-view.js";
import { allRevealed, isShown, newSolution, reveal, toggleMode } from "./solution.js";

export function createSolutionScreen({ onEdit, onSaved, onNew, onAbout }) {
  const titleElement = document.querySelector("#solution-title");
  const hintElement = document.querySelector("#hint");
  const modeButton = document.querySelector("#mode");
  const modeLabel = document.querySelector("#mode span");

  let state = null;

  const gridView = createGrid(document.querySelector("#solution-grid"), {
    onTap: (cell) => update(reveal(state, cell)),
  });

  function update(newState) {
    state = newState;
    render();
  }

  function describeCell(cell) {
    const digit = state.grid[cell];
    if (state.puzzle[cell] !== 0) return { text: digit, style: "given", description: digit };
    if (isShown(state, cell)) return { text: digit, description: `${digit}, solved` };
    if (state.solvable) return { text: "?", description: "hidden" };
    return { text: "–", style: "unsolved", description: "empty" };
  }

  function render() {
    const { grid, solvable, showAll } = state;
    grid.forEach((_, cell) => gridView.show(cell, describeCell(cell)));

    titleElement.classList.toggle("warning", !solvable);
    if (!solvable) titleElement.textContent = "Unable to solve the sudoku";
    else titleElement.textContent = showAll ? "Solution:" : "Hints mode:";

    hintElement.textContent = solvable && !showAll ? "Tap cells to expose values" : "";
    modeButton.hidden = !solvable;
    modeButton.disabled = allRevealed(state);
    modeLabel.textContent = showAll ? "Hints" : "Solution";
    modeButton.setAttribute("aria-label", showAll ? "Show hints" : "Show solution");
  }

  modeButton.addEventListener("click", () => update(toggleMode(state)));
  document.querySelector("#edit").addEventListener("click", onEdit);
  document.querySelector("#solution-saved").addEventListener("click", onSaved);
  document.querySelector("#solution-about").addEventListener("click", onAbout);
  document.querySelector("#solution-new").addEventListener("click", onNew);

  return {
    focus: () => gridView.focus(),
    // Returns whether the puzzle could be solved
    solve(puzzle) {
      update(newSolution(puzzle));
      return state.solvable;
    },
  };
}
