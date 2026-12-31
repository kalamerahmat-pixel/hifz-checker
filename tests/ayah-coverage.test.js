import test from "node:test";
import assert from "node:assert/strict";
import { evaluateAyahCoverage } from "../src/core/ayah-coverage.js";

test("fully covered ayah is not flagged", () => {
  const result = evaluateAyahCoverage([{ hit: true }, { hit: true }]);
  assert.equal(result.shouldFlag, false);
  assert.equal(result.missingCount, 0);
});

test("one unconfirmed isolated missing word in a long ayah is not automatically flagged", () => {
  const result = evaluateAyahCoverage([{ hit: true }, { hit: false }, { hit: true }, { hit: true }]);
  assert.equal(result.shouldFlag, false);
});

test("one confirmed skipped word is flagged even in a long ayah", () => {
  const result = evaluateAyahCoverage([
    { hit: true }, { hit: false, skipped: true }, { hit: true },
    { hit: true }, { hit: true }, { hit: true }
  ]);
  assert.equal(result.shouldFlag, true);
  assert.equal(result.confirmedSkippedCount, 1);
});

test("consecutive missing words are flagged", () => {
  const result = evaluateAyahCoverage([{ hit: true }, { hit: false }, { hit: false }, { hit: true }]);
  assert.equal(result.shouldFlag, true);
  assert.equal(result.hasConsecutiveMissing, true);
});

test("mostly missing ayah is classified as likely skipped", () => {
  const result = evaluateAyahCoverage([{ hit: false }, { hit: false }, { hit: false }, { hit: true }]);
  assert.equal(result.shouldFlag, true);
  assert.equal(result.isLikelySkipped, false);
  const skipped = evaluateAyahCoverage([{ hit: false }, { hit: false }, { hit: false }, { hit: false }, { hit: false }, { hit: true }]);
  assert.equal(skipped.isLikelySkipped, true);
});

test("letter-alternative words are excluded from omission count", () => {
  const result = evaluateAyahCoverage([{ hit: false, letters: "alif lam" }, { hit: true }]);
  assert.equal(result.missingCount, 0);
});
