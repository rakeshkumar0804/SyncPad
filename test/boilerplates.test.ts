import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BOILERPLATES,
  isContentEmptyOrBoilerplate,
  normalizeCode,
} from "../client/src/utils/boilerplates.ts";

test("every supported language has a non-empty boilerplate", () => {
  for (const [language, code] of Object.entries(BOILERPLATES)) {
    assert.ok(code.trim().length > 0, `${language} boilerplate is empty`);
  }
});

test("normalizeCode converts CRLF and CR to LF and trims", () => {
  assert.equal(normalizeCode("  a\r\nb\rc\n"), "a\nb\nc");
});

test("empty and whitespace-only content counts as untouched", () => {
  assert.equal(isContentEmptyOrBoilerplate(""), true);
  assert.equal(isContentEmptyOrBoilerplate("  \r\n\t "), true);
});

test("an untouched boilerplate counts as untouched, even with CRLF endings", () => {
  const python = BOILERPLATES.python.replace(/\n/g, "\r\n");
  assert.equal(isContentEmptyOrBoilerplate(python), true);
});

test("user-written code does not count as boilerplate", () => {
  assert.equal(isContentEmptyOrBoilerplate("print('my own code')"), false);
  assert.equal(
    isContentEmptyOrBoilerplate(`${BOILERPLATES.javascript}\n// edited`),
    false,
  );
});
