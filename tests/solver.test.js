import { solve } from "../src/solver.js";

let failures = 0;

function test(name, body) {
  try {
    body();
    print(`PASS  ${name}`);
  } catch (error) {
    failures += 1;
    print(`FAIL  ${name}\n      ${error.message}`);
  }
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

// Puzzles are written as 81 digits, row by row, with 0 for an empty cell.
const parse = (text) => [...text].map(Number);

// Deliberately independent of the solver: every row, column and box must hold 1-9 once.
function obeysRules(grid) {
  const groups = [];
  for (let i = 0; i < 9; i++) {
    const row = [], column = [], box = [];
    for (let j = 0; j < 9; j++) {
      row.push(grid[i * 9 + j]);
      column.push(grid[j * 9 + i]);
      box.push(grid[(Math.floor(i / 3) * 3 + Math.floor(j / 3)) * 9 + (i % 3) * 3 + (j % 3)]);
    }
    groups.push(row, column, box);
  }
  return groups.every((group) => [...group].sort().join("") === "123456789");
}

function checkSolves(text) {
  const puzzle = parse(text);
  const result = solve(puzzle);
  check(result.solved, "reported as unsolvable");
  check(obeysRules(result.grid), `breaks the rules: ${result.grid.join("")}`);
  check(puzzle.every((v, i) => v === 0 || v === result.grid[i]), "changed a number the user entered");
}

function checkUnsolvable(text) {
  const result = solve(parse(text));
  check(!result.solved && result.grid === null, `gave a solution: ${result.grid?.join("")}`);
}

const WIKIPEDIA = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
const WIKIPEDIA_SOLUTION = "534678912672195348198342567859761423426853791713924856961537284287419635345286179";

test("solves the Wikipedia puzzle from the iOS test", () => {
  check(solve(parse(WIKIPEDIA)).grid?.join("") === WIKIPEDIA_SOLUTION, "wrong solution");
});
test("solves the hard Yediot puzzle", () =>
  checkSolves("700000100100070506002610008403100870000000000090008203800006900901040005006000007"));
test("solves the expert puzzle", () =>
  checkSolves("026000430001900070400050900010007000030000600000201040500000000000009800000300020"));
test("solves a puzzle designed to defeat brute force", () =>
  checkSolves("000000000000003085001020000000507000004000100090000000500000073002010000000040009"));
test("accepts an already complete grid", () => checkSolves(WIKIPEDIA_SOLUTION));

test("does not modify the puzzle passed in", () => {
  const puzzle = parse(WIKIPEDIA);
  check(solve(puzzle).solved, "reported as unsolvable");
  check(puzzle.join("") === WIKIPEDIA, "the input array was modified");
});

test("rejects the impossible puzzle the iOS method 'solved' with two 1s in a row", () =>
  checkUnsolvable("004608002600195308108300569859760003020803701710024000960030284287419035345280970"));
test("rejects the same number twice in a row", () => checkUnsolvable("55" + "0".repeat(79)));
test("rejects the same number twice in a column", () =>
  checkUnsolvable("5" + "0".repeat(26) + "5" + "0".repeat(53)));
test("rejects the same number twice in a box", () =>
  checkUnsolvable("5" + "0".repeat(9) + "5" + "0".repeat(70)));
test("rejects a full grid with a mistake", () => checkUnsolvable("6" + WIKIPEDIA_SOLUTION.slice(1)));

test("rejects a notoriously slow impossible puzzle within a second", () => {
  const start = Date.now();
  checkUnsolvable("000005080000601043000000000010500000000106000300000005530000061000000004000000000");
  const elapsed = Date.now() - start;
  check(elapsed < 1000, `took ${elapsed} ms`);
});

test("never returns an invalid grid across 2,000 altered puzzles", () => {
  let seed = 1;
  const random = (n) => {
    seed = (seed * 48271) % 2147483647; // Repeatable, so any failure can be reproduced
    return seed % n;
  };
  let solved = 0, unsolvable = 0;
  for (let round = 0; round < 2000; round++) {
    const puzzle = parse(WIKIPEDIA_SOLUTION);
    for (let i = 0; i < 10 + random(45); i++) puzzle[random(81)] = 0;
    if (round % 2) puzzle[random(81)] = 1 + random(9);
    const result = solve(puzzle);
    if (result.solved) {
      solved += 1;
      check(obeysRules(result.grid), `invalid solution for ${puzzle.join("")}`);
      check(puzzle.every((v, i) => v === 0 || v === result.grid[i]), `changed an entry in ${puzzle.join("")}`);
    } else {
      unsolvable += 1;
      check(round % 2 === 1, `rejected a solvable puzzle: ${puzzle.join("")}`);
    }
  }
  check(solved > 0 && unsolvable > 0, "the test did not cover both outcomes");
});

print(failures ? `\n${failures} failed` : "\nAll tests passed");
if (failures) throw new Error("Tests failed"); // Makes the script exit with an error code
