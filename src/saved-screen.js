// The list of saved sudokus.

import { countEntries } from "./entry.js";
import { layOutBoxes } from "./grid-view.js";

const formatDate = (time) => {
  const date = new Date(time);
  return `${date.toLocaleTimeString([], { timeStyle: "short" })}, ${date.toLocaleDateString([], { dateStyle: "long" })}`;
};

// Shows only the numbers the user entered, so the list doesn't give away the solution
function makeSmallGrid(grid) {
  const element = document.createElement("span");
  element.className = "grid small";
  element.setAttribute("aria-hidden", "true"); // The button's label describes it instead
  layOutBoxes(element, grid.map((digit) => {
    const cell = document.createElement("span");
    cell.className = digit ? "cell given" : "cell";
    cell.textContent = digit || "–";
    return cell;
  }));
  return element;
}

export function createSavedScreen({ onOpen, onDelete, onBack, onNew, onExport, onImport }) {
  const titleElement = document.querySelector("#saved-title");
  const listElement = document.querySelector("#saved-list");
  const emptyElement = document.querySelector("#saved-empty");
  const messageElement = document.querySelector("#saved-message");
  const exportButton = document.querySelector("#export");
  const fileInput = document.querySelector("#import-file");

  function makeItem(entry) {
    const when = formatDate(entry.created);
    const count = countEntries(entry.grid);

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "open";
    openButton.setAttribute("aria-label", `Open sudoku from ${when}, ${count} value${count === 1 ? "" : "s"}`);
    openButton.append(makeSmallGrid(entry.grid), when);
    openButton.addEventListener("click", () => onOpen(entry));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "tool delete";
    deleteButton.innerHTML = '<svg><use href="#icon-delete"/></svg><span>Delete</span>';
    deleteButton.setAttribute("aria-label", `Delete sudoku from ${when}`);
    deleteButton.addEventListener("click", () => onDelete(entry));

    const item = document.createElement("li");
    item.append(openButton, deleteButton);
    return item;
  }

  document.querySelector("#saved-back").addEventListener("click", onBack);
  document.querySelector("#saved-new").addEventListener("click", onNew);
  exportButton.addEventListener("click", onExport);

  // The button stands in for the browser's own file chooser, which can't be styled to match
  document.querySelector("#import").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const [file] = fileInput.files;
    if (file) await onImport(file);
    fileInput.value = ""; // So that choosing the same file again works
  });

  return {
    focus: () => titleElement.focus(),
    show(entries, canSave, message = "") {
      messageElement.textContent = message;
      exportButton.disabled = entries.length === 0;
      listElement.replaceChildren(...entries.map(makeItem));
      emptyElement.hidden = entries.length > 0 && canSave;
      emptyElement.textContent = canSave
        ? "No saved sudokus yet."
        : "Your browser isn't letting the app save sudokus.";
    },
  };
}
