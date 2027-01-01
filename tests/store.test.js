import { createStore } from "../src/store.js";
import { check, checkEqual, test } from "./testing.js";

// Stands in for the browser's own storage
function fakeStorage(contents = {}) {
  return {
    contents,
    getItem: (key) => contents[key] ?? null,
    setItem: (key, value) => { contents[key] = String(value); },
  };
}
const brokenStorage = {
  getItem() { throw new Error("blocked"); },
  setItem() { throw new Error("blocked"); },
};

const EMPTY = Array(81).fill(0);
const gridWith = (...digits) => EMPTY.map((_, cell) => digits[cell] ?? 0);
const grids = (store) => store.all().map((entry) => entry.grid[0]); // Enough to tell the tests' grids apart
const MINUTE = 60000;

test("saved sudokus are still there when the app is reopened", () => {
  const storage = fakeStorage();
  checkEqual(createStore(storage).save({ id: null, grid: gridWith(5, 3), solved: true }, MINUTE), { ok: true, id: 1 });
  checkEqual(createStore(storage).all(), [{ id: 1, created: MINUTE, grid: gridWith(5, 3), solved: true }]);
});

test("keeps the time only to the minute", () => {
  const store = createStore(fakeStorage());
  store.save({ id: null, grid: gridWith(1) }, 5 * MINUTE + 42123);
  checkEqual(store.all()[0].created, 5 * MINUTE);
});

test("lists the newest sudoku first, even within the same minute", () => {
  const store = createStore(fakeStorage());
  store.save({ id: null, grid: gridWith(1) }, MINUTE);
  store.save({ id: null, grid: gridWith(2) }, 3 * MINUTE);
  store.save({ id: null, grid: gridWith(3) }, 2 * MINUTE);
  store.save({ id: null, grid: gridWith(4) }, 2 * MINUTE + 1);
  checkEqual(grids(store), [2, 4, 3, 1]);
});

test("doesn't save an empty grid", () => {
  const store = createStore(fakeStorage());
  checkEqual(store.save({ id: null, grid: EMPTY }, MINUTE), { ok: true, id: null });
  checkEqual(store.all(), []);
});

test("saving a sudoku again updates it, keeping its date", () => {
  const store = createStore(fakeStorage());
  const { id } = store.save({ id: null, grid: gridWith(1) }, MINUTE);
  checkEqual(store.save({ id, grid: gridWith(1, 2) }, 2 * MINUTE), { ok: true, id });
  checkEqual(store.all(), [{ id, created: MINUTE, grid: gridWith(1, 2), solved: false }]);
});

test("a solved sudoku stays solved until its numbers change", () => {
  const store = createStore(fakeStorage());
  store.save({ id: null, grid: gridWith(1), solved: true }, MINUTE);
  store.save({ id: 1, grid: gridWith(1) }, MINUTE);
  checkEqual(store.all()[0].solved, true);
  store.save({ id: 1, grid: gridWith(2) }, MINUTE);
  checkEqual(store.all()[0].solved, false);
});

test("deletes only the chosen sudoku, and never reuses its number", () => {
  const store = createStore(fakeStorage());
  store.save({ id: null, grid: gridWith(1) }, MINUTE);
  store.save({ id: null, grid: gridWith(2) }, MINUTE);
  store.remove(2);
  checkEqual(grids(store), [1]);
  checkEqual(store.save({ id: null, grid: gridWith(3) }, MINUTE).id, 3);
  checkEqual(store.save({ id: 2, grid: gridWith(2) }, MINUTE).id, 4); // Deleted in another tab, say
});

test("remembers the sudoku being entered", () => {
  const storage = fakeStorage();
  checkEqual(createStore(storage).loadCurrent(), null);
  for (const current of [{ id: null, grid: gridWith(5, 3) }, { id: 7, grid: gridWith(5) }]) {
    createStore(storage).saveCurrent(current);
    checkEqual(createStore(storage).loadCurrent(), current);
  }
});

test("reports when the browser won't save, without crashing", () => {
  const store = createStore(brokenStorage);
  checkEqual(store.save({ id: null, grid: gridWith(1) }, MINUTE), { ok: false, id: null });
  checkEqual(store.add([{ created: MINUTE, grid: gridWith(1), solved: false }]).ok, false);
  checkEqual(store.saveCurrent({ id: null, grid: gridWith(1) }), false);
  checkEqual([store.all(), store.loadCurrent()], [[], null]);
});

test("ignores damaged or illegal data in the browser's storage", () => {
  const storage = fakeStorage();
  createStore(storage).save({ id: null, grid: gridWith(1) }, MINUTE);
  createStore(storage).saveCurrent({ id: 1, grid: gridWith(1) });
  const [savedKey, currentKey] = Object.keys(storage.contents);
  const good = JSON.parse(storage.contents[savedKey]).sudokus[0];
  const bad = [null, { ...good, grid: [1, 2] }, { ...good, grid: gridWith("x") }, { ...good, grid: gridWith(3, 3) },
    { ...good, created: "x" }, { ...good, created: 1e99 }, { ...good, id: "1" }];
  storage.contents[savedKey] = JSON.stringify({ next: "x", sudokus: [...bad, good] });
  checkEqual(createStore(storage).all(), [good]);
  checkEqual(createStore(storage).save({ id: null, grid: gridWith(2) }, MINUTE).id, 2);
  storage.contents[currentKey] = JSON.stringify({ id: 1, grid: gridWith(3, 3) });
  checkEqual(createStore(storage).loadCurrent(), null);
  for (const damage of ["not json", "{}", "null", "[5]", '{"sudokus":5}']) {
    storage.contents[savedKey] = storage.contents[currentKey] = damage;
    checkEqual([createStore(storage).all(), createStore(storage).loadCurrent()], [[], null]);
  }
});

test("adding sudokus skips the ones already here, and repeats", () => {
  const store = createStore(fakeStorage());
  store.save({ id: null, grid: gridWith(1), solved: true }, 9 * MINUTE);
  const sudokus = [1, 2, 3, 2].map((digit) => ({ created: 2 * MINUTE, grid: gridWith(digit), solved: false }));
  checkEqual(store.add(sudokus), { ok: true, added: 2, duplicates: 2 });
  checkEqual(grids(store), [1, 2, 3]); // In the order given, as they share a time
  checkEqual([store.all()[0].created, store.all()[0].solved], [9 * MINUTE, true]); // Ours is untouched
  checkEqual(store.add(sudokus), { ok: true, added: 0, duplicates: 4 });
});

test("uses names that won't clash with other pages at the same address", () => {
  const storage = fakeStorage();
  createStore(storage).save({ id: null, grid: gridWith(1) }, MINUTE);
  createStore(storage).saveCurrent({ id: 1, grid: gridWith(1) });
  const keys = Object.keys(storage.contents);
  check(keys.length === 2 && keys.every((key) => key.startsWith("sudoku-cracker.")), "unprefixed name");
});
