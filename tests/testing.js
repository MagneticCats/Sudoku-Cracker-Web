// A tiny test helper, so the project needs no test framework.
let failures = 0;

export function test(name, body) {
  try {
    body();
    print(`PASS  ${name}`);
  } catch (error) {
    failures += 1;
    print(`FAIL  ${name}\n      ${error.message}`);
  }
}

export function check(condition, message) {
  if (!condition) throw new Error(message);
}

export function checkEqual(actual, expected) {
  const [a, e] = [JSON.stringify(actual), JSON.stringify(expected)];
  check(a === e, `expected ${e} but got ${a}`);
}

export function finish() {
  print(failures ? `\n${failures} failed` : "\nAll tests passed");
  if (failures) throw new Error("Tests failed"); // Makes the script exit with an error code
}
