// Connects the grid entry screen to the entry logic (entry.js).

import { choose, clear, countEntries, newEntry, optionsFor, select } from "./entry.js";
import { createGrid } from "./grid-view.js";
import { DIGITS } from "./rules.js";

export function createEntryScreen({ grid: startingGrid, onChange, onSolve, onSaved, onNew, onAbout }) {
  const countElement = document.querySelector("#count");
  const messageElement = document.querySelector("#message");
  const optionsElement = document.querySelector("#options");
  const solveButton = document.querySelector("#solve");
  const newButton = document.querySelector("#new");

  let state = newEntry(startingGrid);

  const gridView = createGrid(document.querySelector("#grid"), {
    // Tapping the selected cell again deselects it
    onTap: (cell) => update(select(state, state.selected === cell ? null : cell)),
    onArrow: (cell) => update(select(state, cell)),
    onKey: handleKey,
  });

  const optionButtons = DIGITS.map((digit) => makeOption(digit, "option", () => choose(state, digit)));
  const clearButton = makeOption("Clear", "option clear", () => clear(state));
  optionsElement.append(...optionButtons, clearButton);

  function makeOption(label, className, getNewState) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", () => {
      // We're done with this cell, so close the options as the iOS app did
      update(select(getNewState(), null));
      gridView.focus();
    });
    return button;
  }

  function handleKey(key, cell) {
    if (/^[1-9]$/.test(key)) {
      const digit = Number(key);
      update(choose(select(state, cell), digit));
      if (state.grid[cell] !== digit) render(`${digit} can't go here.`);
    } else if (["Backspace", "Delete", "0"].includes(key)) {
      update(clear(select(state, cell)));
    } else if (key === "Escape") {
      update(select(state, null));
    } else {
      return false;
    }
    return true;
  }

  function update(newState) {
    const changed = newState.grid !== state.grid;
    state = newState;
    if (changed) onChange(state.grid);
    render();
  }

  function render(note) {
    const { grid, selected } = state;

    grid.forEach((digit, cell) => {
      gridView.show(cell, {
        text: digit || "–",
        style: digit ? "given" : "",
        description: digit || "empty",
      });
      gridView.cells[cell].setAttribute("aria-pressed", cell === selected);
    });

    const count = countEntries(grid);
    countElement.textContent = `${count} value${count === 1 ? "" : "s"} provided`;
    solveButton.disabled = count === 81;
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

  solveButton.addEventListener("click", () => {
    update(select(state, null));
    onSolve(state.grid);
  });
  document.querySelector("#saved").addEventListener("click", onSaved);
  document.querySelector("#about").addEventListener("click", onAbout);
  newButton.addEventListener("click", onNew);

  render();
  return {
    focus: () => gridView.focus(),
    grid: () => state.grid,
    load: (grid) => update(newEntry(grid)), // An empty grid if none is given
  };
}
