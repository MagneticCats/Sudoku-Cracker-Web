// Starts the app and switches between its screens.

import { createEntryScreen } from "./entry-screen.js";
import { createSolutionScreen } from "./solution-screen.js";

const entryElement = document.querySelector("#entry-screen");
const solutionElement = document.querySelector("#solution-screen");
const newDialog = document.querySelector("#new-dialog");

function askToStartNew() {
  newDialog.returnValue = "";
  newDialog.showModal();
}

const entryScreen = createEntryScreen({
  onSolve(grid) {
    solutionScreen.solve(grid);
    showSolution(true);
  },
  onNew: askToStartNew,
});

const solutionScreen = createSolutionScreen({
  onEdit: () => showSolution(false),
  onNew: askToStartNew,
});

function showSolution(visible) {
  entryElement.hidden = visible;
  solutionElement.hidden = !visible;
  (visible ? solutionScreen : entryScreen).focus();
}

newDialog.addEventListener("close", () => {
  if (newDialog.returnValue !== "clear") return;
  showSolution(false);
  entryScreen.reset();
});
