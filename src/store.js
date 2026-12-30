// Keeps sudokus in the browser's own storage, on this device only.

import { countEntries } from "./entry.js";

const SAVED = "sudoku-cracker.saved";
const CURRENT = "sudoku-cracker.current";

const isGrid = (grid) =>
  Array.isArray(grid) && grid.length === 81 && grid.every((n) => Number.isInteger(n) && n >= 0 && n <= 9);
const isValid = (entry) => typeof entry?.id === "string" && isGrid(entry.grid);

// "storage" is the browser's localStorage. Tests pass in a stand-in.
export function createStore(storage) {
  // Missing or damaged data, or a browser that blocks storage, all count as nothing saved
  function read(key) {
    try {
      return JSON.parse(storage.getItem(key));
    } catch {
      return null;
    }
  }

  // Returns whether it worked: the browser may block storage, or run out of room
  function write(key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function all() {
    const entries = read(SAVED);
    if (!Array.isArray(entries)) return [];
    return entries.filter(isValid).sort((a, b) => b.created - a.created);
  }

  return {
    all, // Every saved sudoku, newest first

    // Adds a sudoku, or updates the one with the same id. Returns false if it couldn't be saved.
    // Leave out "solved" to keep what we already know, as long as the numbers haven't changed.
    save({ id, grid, solved }, now) {
      if (countEntries(grid) === 0) return true;
      const entries = all();
      const old = entries.find((entry) => entry.id === id);
      const unchanged = old !== undefined && old.grid.join() === grid.join();
      const entry = {
        id,
        created: old?.created ?? now,
        grid,
        solved: solved ?? (unchanged && old.solved),
      };
      return write(SAVED, [entry, ...entries.filter((other) => other !== old)]);
    },

    remove: (id) => write(SAVED, all().filter((entry) => entry.id !== id)),

    // The sudoku being entered, so that reloading the page doesn't lose it
    saveCurrent: ({ id, grid }) => write(CURRENT, { id, grid }),
    loadCurrent() {
      const current = read(CURRENT);
      return isValid(current) ? current : null;
    },
  };
}
