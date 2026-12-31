import test from "node:test";
import assert from "node:assert/strict";
import { detectPossibleAyahSubstitution } from "../src/core/ayah-substitution-detector.js";

const current = { surah: 1, ayah: 1 };
const candidates = [
  { surah: 1, ayah: 2, tokens: ["الحمد", "لله", "رب", "العالمين"] },
  { surah: 2, ayah: 3, tokens: ["الذين", "يؤمنون", "بالغيب", "ويقيمون", "الصلاة"] }
];

test("flags a three-word phrase matching another ayah", () => {
  const result = detectPossibleAyahSubstitution(current, candidates, ["ثم", "الذين", "يؤمنون", "بالغيب", "ثم"]);
  assert.equal(result.detected, true);
  assert.equal(result.bestMatch.surah, 2);
  assert.equal(result.bestMatch.ayah, 3);
  assert.equal(result.bestMatch.matchedWords, 3);
});

test("does not flag a short common phrase below threshold", () => {
  const result = detectPossibleAyahSubstitution(current, candidates, ["الحمد", "لله"]);
  assert.equal(result.detected, false);
});

test("excludes the currently selected ayah", () => {
  const result = detectPossibleAyahSubstitution(
    { surah: 1, ayah: 2 },
    candidates,
    ["الحمد", "لله", "رب", "العالمين"]
  );
  assert.equal(result.detected, false);
});

test("reports ambiguity when two ayahs contain an equally long phrase", () => {
  const result = detectPossibleAyahSubstitution(current, [
    { surah: 2, ayah: 1, tokens: ["رب", "العالمين", "الرحمن"] },
    { surah: 3, ayah: 1, tokens: ["رب", "العالمين", "الرحمن"] }
  ], ["رب", "العالمين", "الرحمن"]);
  assert.equal(result.detected, true);
  assert.equal(result.ambiguous, true);
  assert.equal(result.candidates.length, 2);
});

test("supports a stricter minimum phrase length", () => {
  const result = detectPossibleAyahSubstitution(current, candidates, ["الذين", "يؤمنون", "بالغيب"], { minimumRun: 4 });
  assert.equal(result.detected, false);
});
