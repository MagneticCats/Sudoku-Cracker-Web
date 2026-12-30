// Starts the app, switches between its screens, and decides when sudokus are saved.

import { createEntryScreen } from "./entry-screen.js";
import { createSavedScreen } from "./saved-screen.js";
import { createSolutionScreen } from "./solution-screen.js";
import { createStore } from "./store.js";

const makeId = () => crypto.randomUUID();

// Some browser settings block even looking at localStorage
function findStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const store = createStore(findStorage());
const restored = store.loadCurrent();
let currentId = restored?.id ?? makeId();

const elements = {
  entry: document.querySelector("#entry-screen"),
  solution: document.querySelector("#solution-screen"),
  saved: document.querySelector("#saved-screen"),
};
let current = "entry";
let beforeSaved = "entry"; // Where the Back button on the saved screen leads

function show(name) {
  current = name;
  for (const [key, element] of Object.entries(elements)) element.hidden = key !== name;
  window.scrollTo(0, 0);
  screens[name].focus();
}

const save = (solved) => store.save({ id: currentId, grid: screens.entry.grid(), solved }, Date.now());

function setCurrent(id, grid) {
  currentId = id;
  screens.entry.load(grid);
}

async function startNew() {
  // Normally the old sudoku is saved. If the browser refuses, don't throw it away without asking.
  if (!save() && !(await confirm("Start a new sudoku?",
    "Your browser isn't letting the app save, so the numbers you entered will be lost.", "Clear grid"))) return;
  setCurrent(makeId());
  show("entry");
}

function openSaved() {
  const canSave = save();
  beforeSaved = current;
  screens.saved.show(store.all(), canSave);
  show("saved");
}

const screens = {
  entry: createEntryScreen({
    grid: restored?.grid,
    onChange: (grid) => store.saveCurrent({ id: currentId, grid }),
    onSolve(grid) {
      save(screens.solution.solve(grid));
      show("solution");
    },
    onSaved: openSaved,
    onNew: startNew,
  }),

  solution: createSolutionScreen({
    onEdit: () => show("entry"),
    onSaved: openSaved,
    onNew: startNew,
  }),

  saved: createSavedScreen({
    onOpen(entry) {
      setCurrent(entry.id, entry.grid);
      if (entry.solved) screens.solution.solve(entry.grid);
      show(entry.solved ? "solution" : "entry");
    },
    async onDelete(entry) {
      if (!(await confirm("Delete this sudoku?", "This can't be undone.", "Delete"))) return;
      const deleted = store.remove(entry.id);
      if (deleted && entry.id === currentId) {
        // Otherwise the sudoku we just deleted would be saved again later
        setCurrent(makeId());
        beforeSaved = "entry";
      }
      screens.saved.show(store.all(), deleted);
      screens.saved.focus();
    },
    onBack: () => show(beforeSaved),
    onNew: startNew,
  }),
};

// Asks a yes/no question. The answer is false if the user cancels or presses Escape.
function confirm(title, text, action) {
  const dialog = document.querySelector("#confirm");
  document.querySelector("#confirm-title").textContent = title;
  document.querySelector("#confirm-text").textContent = text;
  document.querySelector("#confirm-action").textContent = action;
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "yes"), { once: true });
  });
}
