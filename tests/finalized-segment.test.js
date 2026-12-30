import test from "node:test";
import assert from "node:assert/strict";
import { finalizedArabicTokens } from "../src/core/finalized-segment.js";

test("does not emit tokens from interim speech hypotheses", () => {
  assert.equal(finalizedArabicTokens({ isFinal: false, 0: { transcript: "الله" } }), null);
});

test("emits normalized tokens from a final result", () => {
  assert.deepEqual(finalizedArabicTokens({ isFinal: true, 0: { transcript: "بِسْمِ اللَّهِ" } }), ["بسم", "الله"]);
});

test("handles missing transcript safely", () => {
  assert.deepEqual(finalizedArabicTokens({ isFinal: true }), []);
});
