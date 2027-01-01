import { describeImport, readExport, writeExport } from "../src/transfer.js";
import { check, checkEqual, test } from "./testing.js";

const PUZZLE = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const TIME = Date.UTC(2026, 11, 30, 5, 27);
const good = { saved: "2026-12-30T05:27Z", solved: true, grid: PUZZLE };
const read = (sudokus, extra) => readExport(JSON.stringify({ app: "Sudoku Cracker", version: 1, sudokus, ...extra }));
const entry = { id: 7, created: TIME, grid: [...PUZZLE].map(Number), solved: true };

test("an exported file can be imported again", () =>
  checkEqual(readExport(writeExport([entry])), {
    sudokus: [{ created: TIME, grid: entry.grid, solved: true }], invalid: 0,
  }));

test("the file holds only the agreed details, with no id", () =>
  checkEqual(JSON.parse(writeExport([entry])), { app: "Sudoku Cracker", version: 1, sudokus: [good] }));

test("rejects files that aren't ours", () => {
  for (const text of ["", "hello", "null", "[]", "5", "{}", '{"sudokus":[]}']) checkEqual(readExport(text), null);
  checkEqual(read([good], { app: "Other" }), null);
  checkEqual(read([good], { version: 2 }), null);
  checkEqual(read({ 0: good }), null);
});

test("skips sudokus that break the rules, keeping the good ones", () => {
  const withStart = (start) => ({ ...good, grid: start + PUZZLE.slice(start.length) });
  const result = read([
    withStart("533"), // 3 twice in a row
    { ...good, grid: "5" + "0".repeat(8) + "5" + "0".repeat(71) }, // 5 twice in a column
    { ...good, grid: "5" + "0".repeat(9) + "5" + "0".repeat(70) }, // 5 twice in a box
    good,
  ]);
  checkEqual([result.sudokus.length, result.invalid], [1, 3]);
});

test("skips badly written sudokus", () => {
  const bad = [
    null, 5, "x", [], {},
    { ...good, grid: PUZZLE.slice(1) }, { ...good, grid: PUZZLE + "0" }, { ...good, grid: PUZZLE + "\n" },
    { ...good, grid: "x" + PUZZLE.slice(1) }, { ...good, grid: "٣" + PUZZLE.slice(1) },
    { ...good, grid: [...PUZZLE].map(Number) }, { ...good, grid: "0".repeat(81) },
    { ...good, saved: undefined }, { ...good, saved: TIME }, { ...good, saved: "yesterday" },
    { ...good, saved: "2026-02-31T05:27Z" }, { ...good, saved: "2026-12-30T25:00Z" },
    { ...good, saved: "<img src=x onerror=alert(1)>" },
  ];
  checkEqual(read(bad), { sudokus: [], invalid: bad.length });
});

test("accepts a legal sudoku with no solution, as the entry screen does", () =>
  checkEqual(read([{ ...good, grid: "004608002600195308108300569859760003020803701710024000960030284287419035345280970" }]).invalid, 0));

test("anything but a plain true means not solved, and extra details are dropped", () => {
  const [sudoku] = read([{ ...good, solved: "true", id: 99, name: "x" }]).sudokus;
  checkEqual(sudoku, { created: TIME, grid: entry.grid, solved: false });
});

test("describes what an import did", () => {
  checkEqual(describeImport({ added: 3, duplicates: 2, invalid: 0 }), "3 sudokus added, 2 already here.");
  checkEqual(describeImport({ added: 1, duplicates: 0, invalid: 1 }), "1 sudoku added, 1 skipped because it wasn't valid.");
  checkEqual(describeImport({ added: 0, duplicates: 1, invalid: 2 }), "No sudokus added, 1 already here, 2 skipped because they weren't valid.");
  checkEqual(describeImport({ added: 0, duplicates: 0, invalid: 0 }), "No sudokus added.");
});

test("copes with a very large list", () => {
  const start = Date.now();
  checkEqual(readExport(writeExport(Array(20000).fill(entry))).sudokus.length, 20000);
  check(Date.now() - start < 3000, `took ${Date.now() - start} ms`);
});
