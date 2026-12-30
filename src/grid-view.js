// The 9x9 grids shown on the screens.

import { move } from "./entry.js";

// Arranges 81 cell elements as three rows of three boxes, each holding nine cells
export function layOutBoxes(element, cells) {
  for (let box = 0; box < 9; box++) {
    const boxElement = document.createElement("span");
    boxElement.className = "box";
    const firstCell = Math.floor(box / 3) * 27 + (box % 3) * 3;
    for (let i = 0; i < 9; i++) boxElement.append(cells[firstCell + Math.floor(i / 3) * 9 + (i % 3)]);
    element.append(boxElement);
  }
}

// Makes the grid of buttons used to enter sudokus and show solutions.
// onTap(cell) runs when a cell is tapped, or when Enter or Space is pressed on it.
// onKey(key, cell) runs for other keys, and returns true if it used the key.
export function createGrid(element, { onTap, onArrow = () => {}, onKey = () => false }) {
  let focusCell = 0; // The one cell the Tab key stops at; arrow keys move between the others

  const cells = Array.from({ length: 81 }, (_, cell) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "cell";
    button.tabIndex = cell === focusCell ? 0 : -1;
    button.addEventListener("click", () => {
      focus(cell);
      onTap(cell);
    });
    return button;
  });

  layOutBoxes(element, cells);

  function focus(cell = focusCell) {
    cells[focusCell].tabIndex = -1;
    focusCell = cell;
    cells[focusCell].tabIndex = 0;
    cells[focusCell].focus({ preventScroll: true });
  }

  element.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return; // Leave browser shortcuts alone
    if (event.key.startsWith("Arrow")) {
      focus(move(focusCell, event.key));
      onArrow(focusCell);
    } else if (!onKey(event.key, focusCell)) {
      return;
    }
    event.preventDefault();
  });

  // Sets what a cell shows, its style, and how a screen reader describes it
  function show(cell, { text, style = "", description }) {
    cells[cell].textContent = text;
    cells[cell].className = `cell ${style}`;
    cells[cell].setAttribute("aria-label",
      `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}, ${description}`);
  }

  return { cells, focus, show };
}
