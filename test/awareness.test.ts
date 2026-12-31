import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateGuestName,
  getRandomColor,
  getTextContrastColor,
} from "../client/src/utils/awareness.ts";

test("contrast colour picks dark text on light backgrounds", () => {
  assert.equal(getTextContrastColor("#ffffff"), "#0f172a");
  assert.equal(getTextContrastColor("#facc15"), "#0f172a");
});

test("contrast colour picks white text on dark backgrounds", () => {
  assert.equal(getTextContrastColor("#000000"), "#ffffff");
  assert.equal(getTextContrastColor("#0f172a"), "#ffffff");
  // Rose cursor colour from the presence palette needs white text.
  assert.equal(getTextContrastColor("#E11D48"), "#ffffff");
});

test("contrast colour accepts hex values without a leading hash", () => {
  assert.equal(getTextContrastColor("ffffff"), "#0f172a");
  assert.equal(getTextContrastColor("000000"), "#ffffff");
});

test("guest names are Guest- plus a four digit number", () => {
  for (let i = 0; i < 200; i += 1) {
    assert.match(generateGuestName(), /^Guest-[1-9]\d{3}$/);
  }
});

test("random presence colours are hex pairs with a translucent variant", () => {
  for (let i = 0; i < 200; i += 1) {
    const { color, colorLight } = getRandomColor();
    assert.match(color, /^#[0-9A-F]{6}$/);
    assert.equal(colorLight, `${color}33`);
  }
});
