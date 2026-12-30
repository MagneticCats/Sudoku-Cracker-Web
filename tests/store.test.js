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
const ids = (store) => store.all().map((entry) => entry.id);

test("saved sudokus are still there when the app is reopened", () => {
  const storage = fakeStorage();
  checkEqual(createStore(storage).save({ id: "a", grid: gridWith(5, 3), solved: true }, 1000), true);
  checkEqual(createStore(storage).all(), [{ id: "a", created: 1000, grid: gridWith(5, 3), solved: true }]);
});

test("lists the newest sudoku first", () => {
  const store = createStore(fakeStorage());
  store.save({ id: "a", grid: gridWith(1) }, 1000);
  store.save({ id: "b", grid: gridWith(2) }, 3000);
  store.save({ id: "c", grid: gridWith(3) }, 2000);
  checkEqual(ids(store), ["b", "c", "a"]);
});

test("doesn't save an empty grid", () => {
  const store = createStore(fakeStorage());
  checkEqual(store.save({ id: "a", grid: EMPTY }, 1000), true);
  checkEqual(store.all(), []);
});

test("saving a sudoku again updates it, keeping its date", () => {
  const store = createStore(fakeStorage());
  store.save({ id: "a", grid: gridWith(1) }, 1000);
  store.save({ id: "a", grid: gridWith(1, 2) }, 2000);
  checkEqual(store.all(), [{ id: "a", created: 1000, grid: gridWith(1, 2), solved: false }]);
});

test("a solved sudoku stays solved until its numbers change", () => {
  const store = createStore(fakeStorage());
  store.save({ id: "a", grid: gridWith(1), solved: true }, 1000);
  store.save({ id: "a", grid: gridWith(1) }, 2000);
  checkEqual(store.all()[0].solved, true);
  store.save({ id: "a", grid: gridWith(2) }, 3000);
  checkEqual(store.all()[0].solved, false);
});

test("deletes only the chosen sudoku", () => {
  const store = createStore(fakeStorage());
  store.save({ id: "a", grid: gridWith(1) }, 1000);
  store.save({ id: "b", grid: gridWith(2) }, 2000);
  store.remove("a");
  checkEqual(ids(store), ["b"]);
});

test("remembers the sudoku being entered", () => {
  const storage = fakeStorage();
  checkEqual(createStore(storage).loadCurrent(), null);
  createStore(storage).saveCurrent({ id: "a", grid: gridWith(5, 3) });
  checkEqual(createStore(storage).loadCurrent(), { id: "a", grid: gridWith(5, 3) });
});

test("reports when the browser won't save, without crashing", () => {
  const store = createStore(brokenStorage);
  checkEqual(store.save({ id: "a", grid: gridWith(1) }, 1000), false);
  checkEqual(store.saveCurrent({ id: "a", grid: gridWith(1) }), false);
  checkEqual([store.all(), store.loadCurrent()], [[], null]);
});

test("ignores damaged data", () => {
  const storage = fakeStorage();
  createStore(storage).save({ id: "good", grid: gridWith(1) }, 1000);
  createStore(storage).saveCurrent({ id: "good", grid: gridWith(1) });
  const [savedKey, currentKey] = Object.keys(storage.contents);
  const good = JSON.parse(storage.contents[savedKey])[0];
  storage.contents[savedKey] = JSON.stringify([good, null, { ...good, grid: [1, 2] }, { ...good, grid: gridWith("x") }]);
  checkEqual(ids(createStore(storage)), ["good"]);
  for (const damage of ["not json", "{}", "null", "[5]"]) {
    storage.contents[savedKey] = storage.contents[currentKey] = damage;
    checkEqual([createStore(storage).all(), createStore(storage).loadCurrent()], [[], null]);
  }
});

test("uses names that won't clash with other pages at the same address", () => {
  const storage = fakeStorage();
  createStore(storage).save({ id: "a", grid: gridWith(1) }, 1000);
  createStore(storage).saveCurrent({ id: "a", grid: gridWith(1) });
  check(Object.keys(storage.contents).every((key) => key.startsWith("sudoku-cracker.")), "unprefixed name");
});
