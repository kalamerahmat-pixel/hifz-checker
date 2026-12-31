import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseTanzilSimpleText } from "../src/core/tanzil-simple-reference.js";

test("parses the complete bundled Tanzil Simple reference", async () => {
  const source = await readFile(new URL("../data/quran-simple.txt", import.meta.url), "utf8");
  const parsed = parseTanzilSimpleText(source);
  assert.equal(parsed.ayahs.length, 6236);
  assert.equal(parsed.ayahs[0].surah.number, 1);
  assert.equal(parsed.ayahs[0].numberInSurah, 1);
  assert.equal(parsed.ayahs[6235].surah.number, 114);
  assert.equal(parsed.ayahs[6235].numberInSurah, 6);
  assert.equal(parsed.source.edition, "quran-simple");
});

test("preserves Arabic text exactly, including diacritics and Quranic marks", () => {
  const source = "1|1|بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ\n" +
    "1|2|الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ\n";
  assert.equal(parseTanzilSimpleText(source, { requireComplete: false }).ayahs[0].text,
    "بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ");
});

test("rejects duplicate ayahs and broken sequence", () => {
  assert.throws(() => parseTanzilSimpleText("1|1|ا\n1|1|ب", { requireComplete: false }), /Duplicate/);
  assert.throws(() => parseTanzilSimpleText("1|1|ا\n1|3|ج", { requireComplete: false }), /sequence break/);
});

test("rejects malformed record rows", () => {
  assert.throws(() => parseTanzilSimpleText("1|1"), /Malformed/);
});
