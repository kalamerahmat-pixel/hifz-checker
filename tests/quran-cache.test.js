import test from "node:test";
import assert from "node:assert/strict";
import { quranCacheKey, createQuranCacheRecord, isValidQuranCacheRecord } from "../src/core/quran-cache.js";

test("creates stable surah and juz keys", () => {
  assert.equal(quranCacheKey("surah", 2), "surah:2");
  assert.equal(quranCacheKey("juz", 30), "juz:30");
  assert.throws(() => quranCacheKey("surah", 115));
});

test("creates and validates versioned cache records", () => {
  const record = createQuranCacheRecord("surah", 1, { ayahs: [{ text: "بسم" }] }, 123);
  assert.equal(record.schemaVersion, 1);
  assert.equal(isValidQuranCacheRecord(record, "surah", 1), true);
  assert.equal(isValidQuranCacheRecord(record, "surah", 2), false);
  assert.equal(isValidQuranCacheRecord({ ...record, schemaVersion: 0 }, "surah", 1), false);
});

test("rejects empty payloads", () => {
  assert.throws(() => createQuranCacheRecord("juz", 1, { ayahs: [] }));
});
