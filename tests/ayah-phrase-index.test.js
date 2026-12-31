import test from "node:test";
import assert from "node:assert/strict";
import { createAyahPhraseIndex, searchAyahPhraseIndex } from "../src/core/ayah-phrase-index.js";

const ayahs = [
  { surah: 1, ayah: 1, tokens: ["بسم", "الله", "الرحمن", "الرحيم"] },
  { surah: 2, ayah: 2, tokens: ["ذلك", "الكتاب", "لا", "ريب", "فيه", "هدى"] },
  { surah: 3, ayah: 4, tokens: ["لا", "ريب", "فيه", "هدى", "للمتقين"] }
];
const index = createAyahPhraseIndex(ayahs);

test("finds a matching phrase anywhere in the indexed Quran", () => {
  const result = searchAyahPhraseIndex({ surah: 1, ayah: 1 }, index, ["ثم", "ذلك", "الكتاب", "لا", "ريب"]);
  assert.equal(result.detected, true);
  assert.equal(result.bestMatch.surah, 2);
  assert.equal(result.bestMatch.ayah, 2);
  assert.equal(result.bestMatch.matchedWords, 4);
});

test("excludes the currently selected ayah", () => {
  const result = searchAyahPhraseIndex({ surah: 1, ayah: 1 }, index, ["بسم", "الله", "الرحمن", "الرحيم"]);
  assert.equal(result.detected, false);
});

test("reports equally long matches as ambiguous", () => {
  const result = searchAyahPhraseIndex({ surah: 1, ayah: 1 }, index, ["لا", "ريب", "فيه", "هدى"]);
  assert.equal(result.detected, true);
  assert.equal(result.ambiguous, true);
  assert.equal(result.candidates.length, 2);
});

test("does not flag phrases shorter than the configured threshold", () => {
  const strict = createAyahPhraseIndex(ayahs, { minimumRun: 4 });
  const result = searchAyahPhraseIndex({ surah: 1, ayah: 1 }, strict, ["لا", "ريب", "فيه"]);
  assert.equal(result.detected, false);
});

test("does not join a phrase across ayah boundaries", () => {
  const split = createAyahPhraseIndex([
    { surah: 1, ayah: 1, tokens: ["واحد", "اثنان"] },
    { surah: 1, ayah: 2, tokens: ["ثلاثة", "أربعة"] }
  ]);
  const result = searchAyahPhraseIndex({ surah: 1, ayah: 1 }, split, ["واحد", "اثنان", "ثلاثة", "أربعة"]);
  assert.equal(result.detected, false);
});
