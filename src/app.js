// Connects the grid entry screen (index.html) to the entry logic (entry.js).

import { choose, clear, countEntries, move, newEntry, optionsFor, select } from "./entry.js";
import { DIGITS } from "./rules.js";

const gridElement = document.querySelector("#grid");
const countElement = document.querySelector("#count");
const messageElement = document.querySelector("#message");
const optionsElement = document.querySelector("#options");
const newButton = document.querySelector("#new");
const newDialog = document.querySelector("#new-dialog");

let state = newEntry();
let focusCell = 0; // The one cell the Tab key stops at; arrow keys move between the others

function makeButton(className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.addEventListener("click", onClick);
  return button;
}

const cells = state.grid.map((_, cell) =>
  makeButton("cell", () => {
    // Tapping the selected cell again deselects it
    update(select(state, state.selected === cell ? null : cell), cell);
  }));

// Three rows of three boxes, each holding nine cells
for (let box = 0; box < 9; box++) {
  const boxElement = document.createElement("div");
  boxElement.className = "box";
  const firstCell = Math.floor(box / 3) * 27 + (box % 3) * 3;
  for (let i = 0; i < 9; i++) boxElement.append(cells[firstCell + Math.floor(i / 3) * 9 + (i % 3)]);
  gridElement.append(boxElement);
}

const optionButtons = DIGITS.map((digit) => {
  const button = makeButton("option", () => finishCell(choose(state, digit)));
  button.textContent = digit;
  return button;
});
const clearButton = makeButton("option clear", () => finishCell(clear(state)));
clearButton.textContent = "Clear";
optionsElement.append(...optionButtons, clearButton);

// After tapping an option we're done with this cell, so close the options as the iOS app did
function finishCell(newState) {
  update(select(newState, null), focusCell);
}

function update(newState, cellToFocus) {
  state = newState;
  focusCell = cellToFocus;
  render();
  cells[focusCell].focus({ preventScroll: true });
}

function render(note) {
  const { grid, selected } = state;

  cells.forEach((element, cell) => {
    const digit = grid[cell];
    element.textContent = digit || "–";
    element.classList.toggle("filled", digit !== 0);
    element.setAttribute("aria-pressed", cell === selected);
    element.setAttribute("aria-label",
      `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}, ${digit || "empty"}`);
    element.tabIndex = cell === focusCell ? 0 : -1;
  });

  const count = countEntries(grid);
  countElement.textContent = `${count} value${count === 1 ? "" : "s"} provided`;
  newButton.disabled = count === 0;

  const options = selected === null ? [] : optionsFor(grid, selected);
  optionsElement.hidden = options.length === 0;
  optionButtons.forEach((button, i) => {
    button.classList.toggle("unavailable", !options.includes(DIGITS[i]));
    button.setAttribute("aria-pressed", selected !== null && grid[selected] === DIGITS[i]);
  });
  clearButton.classList.toggle("unavailable", selected === null || grid[selected] === 0);

  const stuck = selected !== null && options.length === 0;
  messageElement.classList.toggle("warning", stuck || note !== undefined);
  if (note) messageElement.textContent = note;
  else if (stuck) messageElement.textContent = "No number fits here. Please change other values.";
  else messageElement.textContent = selected === null ? "Choose a cell" : "Select value:";
}

gridElement.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return; // Leave browser shortcuts alone

  if (event.key.startsWith("Arrow")) {
    const cell = move(focusCell, event.key);
    update(select(state, cell), cell);
  } else if (/^[1-9]$/.test(event.key)) {
    const digit = Number(event.key);
    const selected = select(state, focusCell);
    update(choose(selected, digit), focusCell);
    if (state.grid[focusCell] !== digit) render(`${digit} can't go here.`);
  } else if (["Backspace", "Delete", "0"].includes(event.key)) {
    update(clear(select(state, focusCell)), focusCell);
  } else if (event.key === "Escape") {
    update(select(state, null), focusCell);
  } else {
    return;
  }
  event.preventDefault();
});

newButton.addEventListener("click", () => {
  newDialog.returnValue = "";
  newDialog.showModal();
});
newDialog.addEventListener("close", () => {
  if (newDialog.returnValue === "clear") update(newEntry(), 0);
});

render();
