import test from "node:test";
import assert from "node:assert/strict";
import { quranCacheKey, createQuranCacheRecord, isValidQuranCacheRecord, QURAN_TEXT_SOURCE } from "../src/core/quran-cache.js";

test("creates stable surah and juz keys", () => {
  assert.equal(quranCacheKey("surah", 2), "surah:2");
  assert.equal(quranCacheKey("juz", 30), "juz:30");
  assert.throws(() => quranCacheKey("surah", 115));
});

test("creates and validates versioned cache records", () => {
  const record = createQuranCacheRecord("surah", 1, { ayahs: [{ text: "بسم" }] }, 123);
  assert.equal(record.schemaVersion, 2);
  assert.deepEqual(record.source, QURAN_TEXT_SOURCE);
  assert.equal(isValidQuranCacheRecord(record, "surah", 1), true);
  assert.equal(isValidQuranCacheRecord(record, "surah", 2), false);
  assert.equal(isValidQuranCacheRecord({ ...record, schemaVersion: 0 }, "surah", 1), false);
});

test("rejects empty payloads", () => {
  assert.throws(() => createQuranCacheRecord("juz", 1, { ayahs: [] }));
});

test("rejects cached records with altered Quran source provenance", () => {
  const record = createQuranCacheRecord("surah", 1, { ayahs: [{ text: "بسم" }] }, 123);
  assert.equal(isValidQuranCacheRecord({ ...record, source: { ...record.source, edition: "unknown" } }, "surah", 1), false);
});
