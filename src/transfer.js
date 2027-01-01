// Turns saved sudokus into the text of an export file, and back.

import { countEntries } from "./entry.js";
import { isLegalGrid } from "./rules.js";

const APP = "Sudoku Cracker";
const VERSION = 1; // Raise this if the format changes, so that older files can still be recognised

// Dates look like 2026-12-30T05:27Z: to the minute, and in UTC so they don't reveal the time zone
const writeDate = (time) => `${new Date(time).toISOString().slice(0, 16)}Z`;

// Returns null unless it is a real date written exactly as above
function readDate(text) {
  if (typeof text !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(text)) return null;
  const time = Date.parse(text);
  return Number.isNaN(time) || writeDate(time) !== text ? null : time;
}

export function writeExport(entries) {
  const sudokus = entries.map(({ created, solved, grid }) => ({
    saved: writeDate(created),
    solved,
    grid: grid.join(""),
  }));
  return JSON.stringify({ app: APP, version: VERSION, sudokus }, null, 2);
}

function readSudoku(sudoku) {
  const created = readDate(sudoku?.saved);
  if (created === null || typeof sudoku.grid !== "string" || !/^[0-9]{81}$/.test(sudoku.grid)) return null;
  const grid = [...sudoku.grid].map(Number);
  if (!isLegalGrid(grid) || countEntries(grid) === 0) return null;
  return { created, grid, solved: sudoku.solved === true };
}

// The file could contain anything, so nothing in it is trusted.
// Returns the good sudokus and how many were invalid, or null if it isn't one of our files.
export function readExport(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  if (file?.app !== APP || file.version !== VERSION || !Array.isArray(file.sudokus)) return null;
  const sudokus = file.sudokus.map(readSudoku).filter((sudoku) => sudoku !== null);
  return { sudokus, invalid: file.sudokus.length - sudokus.length };
}

export function describeImport({ added, duplicates, invalid }) {
  const parts = [`${added || "No"} sudoku${added === 1 ? "" : "s"} added`];
  if (duplicates) parts.push(`${duplicates} already here`);
  if (invalid) parts.push(`${invalid} skipped because ${invalid === 1 ? "it wasn't" : "they weren't"} valid`);
  return `${parts.join(", ")}.`;
}
