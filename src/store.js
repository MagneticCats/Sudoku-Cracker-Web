// Keeps sudokus in the browser's own storage, on this device only.

import { countEntries } from "./entry.js";
import { isLegalGrid } from "./rules.js";

const SAVED = "sudoku-cracker.saved";
const CURRENT = "sudoku-cracker.current";
const MINUTE = 60000;

// An id is just a number, like a row in a list: 1, 2, 3. It never leaves the browser.
const isId = (id) => Number.isSafeInteger(id) && id > 0;
const isDate = (time) => typeof time === "number" && !Number.isNaN(new Date(time).getTime());
const isEntry = (entry) => isId(entry?.id) && isDate(entry.created) && isLegalGrid(entry.grid);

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

  // "next" is the id for the next new sudoku. It only goes up, so ids are never reused.
  function load() {
    const saved = read(SAVED);
    const sudokus = Array.isArray(saved?.sudokus) ? saved.sudokus.filter(isEntry) : [];
    const highest = sudokus.reduce((max, entry) => Math.max(max, entry.id), 0);
    return { next: Math.max(isId(saved?.next) ? saved.next : 1, highest + 1), sudokus };
  }

  const all = () => load().sudokus.sort((a, b) => b.created - a.created || b.id - a.id);

  return {
    all, // Every saved sudoku, newest first

    // Updates the sudoku with this id, or adds a new one if the id is null or no longer there.
    // Leave out "solved" to keep what we already know, as long as the numbers haven't changed.
    // Returns whether it worked, and the sudoku's id.
    save({ id, grid, solved }, now) {
      if (countEntries(grid) === 0) return { ok: true, id };
      const { next, sudokus } = load();
      const old = sudokus.find((entry) => entry.id === id);
      const unchanged = old !== undefined && old.grid.join() === grid.join();
      const entry = {
        id: old?.id ?? next,
        created: old?.created ?? Math.floor(now / MINUTE) * MINUTE,
        grid,
        solved: solved ?? (unchanged && old.solved),
      };
      const ok = write(SAVED, {
        next: old ? next : next + 1,
        sudokus: [...sudokus.filter((other) => other !== old), entry],
      });
      return { ok, id: ok ? entry.id : id };
    },

    // Adds imported sudokus, skipping any whose numbers match one already here
    add(imported) {
      let { next, sudokus } = load();
      const seen = new Set(sudokus.map((entry) => entry.grid.join()));
      const fresh = imported.filter(({ grid }) => {
        const isNew = !seen.has(grid.join());
        seen.add(grid.join());
        return isNew;
      });
      // Numbered from the end, so that those sharing a date are listed in the order given
      const entries = fresh.reverse().map(({ created, grid, solved }) => ({ id: next++, created, grid, solved }));
      const ok = write(SAVED, { next, sudokus: [...sudokus, ...entries] });
      return { ok, added: entries.length, duplicates: imported.length - entries.length };
    },

    remove(id) {
      const { next, sudokus } = load();
      return write(SAVED, { next, sudokus: sudokus.filter((entry) => entry.id !== id) });
    },

    // The sudoku being entered, so that reloading the page doesn't lose it
    saveCurrent: ({ id, grid }) => write(CURRENT, { id, grid }),
    loadCurrent() {
      const current = read(CURRENT);
      const isValid = (current?.id === null || isId(current?.id)) && isLegalGrid(current.grid);
      return isValid ? current : null;
    },
  };
}
