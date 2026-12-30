import test from "node:test";
import assert from "node:assert/strict";
import {
  matchesArabicToken,
  normalizeArabicToken,
  tokenizeArabic
} from "../src/core/arabic-normalization.js";

test("removes tashkeel and tatweel without changing base letters", () => {
  assert.equal(normalizeArabicToken("الرَّحْمَٰن"), "الرحمن");
  assert.equal(normalizeArabicToken("اللّٰه"), "الله");
  assert.equal(normalizeArabicToken("السَّلَامُ"), "السلام");
});

test("normalizes common alef and hamza carrier variants", () => {
  assert.equal(normalizeArabicToken("إِيَّاكَ"), "اياك");
  assert.equal(normalizeArabicToken("ٱلْحَمْدُ"), "الحمد");
  assert.equal(normalizeArabicToken("مُؤْمِن"), "مومن");
  assert.equal(normalizeArabicToken("شَيْء"), "شيء");
});

test("does not collapse ta marbuta into ha", () => {
  assert.notEqual(normalizeArabicToken("رحمة"), normalizeArabicToken("رحمه"));
  assert.equal(matchesArabicToken("رحمه", "رحمة"), false);
});

test("tokenizes Arabic text and removes empty punctuation tokens", () => {
  assert.deepEqual(tokenizeArabic("بِسْمِ اللَّهِ، الرَّحْمَٰنِ"), ["بسم", "الله", "الرحمن"]);
});

test("matching is exact after normalization and rejects partial words", () => {
  assert.equal(matchesArabicToken("الْعَالَمِينَ", "العالمين"), true);
  assert.equal(matchesArabicToken("العالم", "العالمين"), false);
  assert.equal(matchesArabicToken("", "الله"), false);
});
