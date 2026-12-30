import test from "node:test";
import assert from "node:assert/strict";
import { alignFinalizedTokens } from "../src/core/sequence-aligner.js";

test("aligns a fully matching finalized sequence", () => {
  const result = alignFinalizedTokens(["بسم", "الله", "الرحمن"], ["بِسْمِ", "اللَّهُ", "الرَّحْمَٰن"]);
  assert.equal(result.matched, 3);
  assert.equal(result.missing, 0);
  assert.equal(result.unexpected, 0);
  assert.equal(result.substitutions, 0);
});

test("reports a skipped expected word without shifting later matches", () => {
  const result = alignFinalizedTokens(["بسم", "الله", "الرحمن", "الرحيم"], ["بسم", "الله", "الرحيم"]);
  assert.deepEqual(result.operations.map(item => item.type), ["matched", "matched", "missing", "matched"]);
  assert.equal(result.missing, 1);
});

test("reports an extra repeated token as unexpected", () => {
  const result = alignFinalizedTokens(["الله", "الرحمن"], ["الله", "الله", "الرحمن"]);
  assert.equal(result.matched, 2);
  assert.equal(result.unexpected, 1);
});

test("does not silently accept a different word as a match", () => {
  const result = alignFinalizedTokens(["رحمة"], ["رحمه"]);
  assert.equal(result.matched, 0);
  assert.equal(result.substitutions, 1);
  assert.equal(result.cost, 2);
});

test("handles empty expected and recognized sequences", () => {
  assert.equal(alignFinalizedTokens([], []).operations.length, 0);
  assert.equal(alignFinalizedTokens(["الله"], []).missing, 1);
  assert.equal(alignFinalizedTokens([], ["الله"]).unexpected, 1);
});

test("classifies a one-word mismatch as one substitution, not two edits", () => {
  const result = alignFinalizedTokens(["رحمة"], ["رحمه"]);
  assert.equal(result.substitutions, 1);
  assert.equal(result.missing, 0);
  assert.equal(result.unexpected, 0);
  assert.deepEqual(result.operations.map(item => item.type), ["substitution"]);
});

test("preserves a later exact match when an earlier word is substituted", () => {
  const result = alignFinalizedTokens(["بسم", "الله", "الرحمن"], ["بسم", "رحمه", "الرحمن"]);
  assert.deepEqual(result.operations.map(item => item.type), ["matched", "substitution", "matched"]);
  assert.equal(result.matched, 2);
  assert.equal(result.substitutions, 1);
});
