// Starts the app, switches between its screens, and decides when sudokus are saved.

import { createAboutScreen } from "./about-screen.js";
import { createEntryScreen } from "./entry-screen.js";
import { createSavedScreen } from "./saved-screen.js";
import { createSolutionScreen } from "./solution-screen.js";
import { createStore } from "./store.js";
import { describeImport, readExport, writeExport } from "./transfer.js";

const MAX_FILE_SIZE = 5_000_000; // In bytes. Browsers give the app about this much room to save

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
let currentId = restored?.id ?? null; // Null until the sudoku being entered is first saved

const elements = {
  entry: document.querySelector("#entry-screen"),
  solution: document.querySelector("#solution-screen"),
  saved: document.querySelector("#saved-screen"),
  about: document.querySelector("#about-screen"),
};
let current = "entry";
let previous = "entry"; // Where the Back button on the saved and About screens leads

function show(name) {
  current = name;
  for (const [key, element] of Object.entries(elements)) element.hidden = key !== name;
  window.scrollTo(0, 0);
  screens[name].focus();
}

// Saves the sudoku being entered. Returns whether it worked.
function save(solved) {
  const grid = screens.entry.grid();
  const result = store.save({ id: currentId, grid, solved }, Date.now());
  if (result.id !== currentId) {
    currentId = result.id;
    store.saveCurrent({ id: currentId, grid });
  }
  return result.ok;
}

function setCurrent(id, grid) {
  currentId = id;
  screens.entry.load(grid);
}

async function startNew() {
  // Normally the old sudoku is saved. If the browser refuses, don't throw it away without asking.
  if (!save() && !(await confirm("Start a new sudoku?",
    "Your browser isn't letting the app save, so the numbers you entered will be lost.", "Clear grid"))) return;
  setCurrent(null);
  show("entry");
}

function openSaved() {
  const canSave = save();
  previous = current;
  screens.saved.show(store.all(), canSave);
  show("saved");
}

// Hands the browser a file to download. Nothing leaves the device.
function exportSaved() {
  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const url = URL.createObjectURL(new Blob([writeExport(store.all())], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `sudoku-cracker-${date}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000); // Once the browser has surely finished with it
}

// Returns a message saying what happened
async function importFile(file) {
  if (file.size > MAX_FILE_SIZE) return "That file is too large to be a Sudoku Cracker export.";
  const contents = await file.text().then(readExport, () => null);
  if (contents === null) return "That isn't a Sudoku Cracker export, or it's damaged. Nothing was added.";
  const { ok, added, duplicates } = store.add(contents.sudokus);
  if (!ok) return "Your browser couldn't save these sudokus. Nothing was added.";
  return describeImport({ added, duplicates, invalid: contents.invalid });
}

function openAbout() {
  previous = current;
  show("about");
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
    onAbout: openAbout,
  }),

  solution: createSolutionScreen({
    onEdit: () => show("entry"),
    onSaved: openSaved,
    onNew: startNew,
    onAbout: openAbout,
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
        setCurrent(null);
        previous = "entry";
      }
      screens.saved.show(store.all(), deleted);
      screens.saved.focus();
    },
    onBack: () => show(previous),
    onNew: startNew,
    onExport: exportSaved,
    async onImport(file) {
      const message = await importFile(file);
      screens.saved.show(store.all(), true, message);
      window.scrollTo(0, 0); // Where the message is
    },
  }),

  about: createAboutScreen({ onBack: () => show(previous) }),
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
