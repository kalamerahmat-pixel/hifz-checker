import test from "node:test";
import assert from "node:assert/strict";
import { evaluateAsrTranscript, tokenizeArabicForAsr } from "../src/core/asr-evaluation.js";

test("tokenizes Arabic using the app normalization rules", () => {
  assert.deepEqual(tokenizeArabicForAsr("بِسْمِ اللَّهِ"), ["بسم", "الله"]);
});

test("reports exact transcript as zero WER", () => {
  const result = evaluateAsrTranscript("بسم الله الرحمن الرحيم", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ");
  assert.equal(result.wer, 0);
  assert.equal(result.matches, 4);
  assert.equal(result.errors, 0);
});

test("separates substitution, deletion and insertion", () => {
  const result = evaluateAsrTranscript("الحمد لله رب العالمين الرحمن الرحيم", "الحمد لله كريم الرحمن الرحيم زيادة");
  assert.equal(result.substitutions, 1);
  assert.equal(result.deletions, 1);
  assert.equal(result.insertions, 1);
  assert.equal(result.errors, 3);
  assert.equal(result.wer, 0.5);
});

test("handles empty reference safely", () => {
  assert.equal(evaluateAsrTranscript("", "").wer, 0);
  assert.equal(evaluateAsrTranscript("", "الله").wer, 1);
});
