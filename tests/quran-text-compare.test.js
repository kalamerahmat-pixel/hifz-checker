import test from "node:test";
import assert from "node:assert/strict";
import { compareQuranTextSources } from "../src/core/quran-text-compare.js";

const ayah = (surah, numberInSurah, text) => ({
  surah: { number: surah }, numberInSurah, text
});

test("reports exact equality without normalizing Arabic text", () => {
  const a = { ayahs: [ayah(1, 1, "بِسْمِ اللَّهِ"), ayah(1, 2, "الْحَمْدُ")] };
  assert.equal(compareQuranTextSources(a, structuredClone(a)).identical, true);
});

test("detects even a single-character or diacritic difference", () => {
  const reference = { ayahs: [ayah(1, 1, "بِسْمِ اللَّهِ")] };
  const candidate = { ayahs: [ayah(1, 1, "بسم الله")] };
  const result = compareQuranTextSources(reference, candidate);
  assert.equal(result.identical, false);
  assert.deepEqual(result.different.map(x => x.ayah), ["1:1"]);
});

test("reports missing and extra ayahs separately", () => {
  const reference = { ayahs: [ayah(1, 1, "ا"), ayah(1, 2, "ب")] };
  const candidate = { ayahs: [ayah(1, 1, "ا"), ayah(1, 3, "ج")] };
  const result = compareQuranTextSources(reference, candidate);
  assert.deepEqual(result.missing, ["1:2"]);
  assert.deepEqual(result.extra, ["1:3"]);
});

test("rejects duplicate ayah identifiers", () => {
  const payload = { ayahs: [ayah(1, 1, "ا"), ayah(1, 1, "ب")] };
  assert.throws(() => compareQuranTextSources(payload, payload), /duplicate ayah/);
});
