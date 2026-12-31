import test from "node:test";
import assert from "node:assert/strict";
import { validateQuranPayload } from "../src/core/quran-integrity.js";

const ayah = (surah, numberInSurah, number, text = "بسم الله") => ({
  surah: { number: surah }, numberInSurah, number, text
});

test("accepts a complete surah payload", () => {
  const data = { ayahs: Array.from({ length: 7 }, (_, i) => ayah(1, i + 1, i + 1)) };
  assert.equal(validateQuranPayload(data, { surahNumber: 1 }).length, 7);
});

test("accepts a juz-like payload beginning mid-surah with canonical global numbers", () => {
  const data = { ayahs: [ayah(2, 20, 27), ayah(2, 21, 28), ayah(2, 22, 29)] };
  assert.equal(validateQuranPayload(data).length, 3);
});

test("rejects empty payload and empty text", () => {
  assert.throws(() => validateQuranPayload({ ayahs: [] }), /no ayahs/);
  assert.throws(() => validateQuranPayload({ ayahs: [ayah(1, 1, 1, " ")] }), /Empty Quran text/);
});

test("rejects broken global numbering and ayah numbering", () => {
  assert.throws(() => validateQuranPayload({ ayahs: [ayah(1, 1, 1), ayah(1, 3, 3)] }), /Global ayah sequence break/);
  assert.throws(() => validateQuranPayload({ ayahs: [ayah(2, 20, 27), ayah(2, 22, 29)] }), /Global ayah sequence break/);
});

test("rejects unexpected surah and invalid surah transition", () => {
  assert.throws(() => validateQuranPayload({ ayahs: [ayah(2, 1, 8)] }, { surahNumber: 1 }), /Unexpected surah/);
  assert.throws(() => validateQuranPayload({ ayahs: [ayah(1, 1, 1), ayah(2, 2, 9)] }), /Global ayah sequence break/);
});

test("rejects a truncated complete-surah payload", () => {
  const data = { ayahs: [ayah(1, 1, 1), ayah(1, 2, 2)] };
  assert.throws(() => validateQuranPayload(data, { surahNumber: 1 }), /expected 7/);
});

test("still accepts juz payloads that begin mid-surah", () => {
  const data = { ayahs: [ayah(2, 20, 27), ayah(2, 21, 28)] };
  assert.equal(validateQuranPayload(data).length, 2);
});

test("rejects an ayah number beyond the surah limit even in partial payloads", () => {
  const data = { ayahs: [ayah(1, 8, 8)] };
  assert.throws(() => validateQuranPayload(data), /exceeds surah 1 limit/);
});

test("rejects a global ayah number that does not match the surah position", () => {
  const data = { ayahs: [ayah(2, 1, 9), ayah(2, 2, 10)] };
  assert.throws(() => validateQuranPayload(data), /Global ayah number mismatch/);
});
