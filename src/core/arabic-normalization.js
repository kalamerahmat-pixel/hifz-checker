/**
 * Conservative Arabic text normalization for Hifz Checker.
 *
 * This module intentionally does not perform fuzzy matching. Recognition
 * engines can omit tashkeel and vary common alef/hamza spellings; those
 * differences are normalized, while distinct letters such as ة and ه remain
 * distinct to reduce false-positive matches.
 */

const DIACRITICS_AND_QURAN_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g;
const NON_ARABIC_SEPARATORS = /[^\u0621-\u064A\s]/g;

/**
 * Normalize one Arabic token for conservative speech-recognition comparison.
 * This is not a tajweed, harakat, or Uthmani-script validator.
 */
export function normalizeArabicToken(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(DIACRITICS_AND_QURAN_MARKS, "")
    .replace(/\u0640/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(NON_ARABIC_SEPARATORS, "")
    .trim();
}

/** Split normalized Arabic text into non-empty tokens. */
export function tokenizeArabic(value) {
  return String(value ?? "")
    .split(/\s+/)
    .map(normalizeArabicToken)
    .filter(Boolean);
}

/** Exact equality after conservative normalization; no fuzzy acceptance. */
export function matchesArabicToken(recognized, expected) {
  const actual = normalizeArabicToken(recognized);
  const target = normalizeArabicToken(expected);
  return actual.length > 0 && target.length > 0 && actual === target;
}
