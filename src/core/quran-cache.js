export const QURAN_CACHE_SCHEMA_VERSION = 2;
export const QURAN_TEXT_SOURCE = Object.freeze({ provider: "AlQuran Cloud", edition: "quran-simple", endpoint: "https://api.alquran.cloud/v1/" });

export function quranCacheKey(kind, number) {
  if (!["surah", "juz"].includes(kind) || !Number.isInteger(number) || number < 1 || number > (kind === "surah" ? 114 : 30)) {
    throw new TypeError("Invalid Quran cache key");
  }
  return kind + ":" + number;
}

export function createQuranCacheRecord(kind, number, payload, savedAt = Date.now()) {
  if (!payload || !Array.isArray(payload.ayahs) || payload.ayahs.length === 0 || !Number.isFinite(savedAt)) {
    throw new TypeError("Invalid Quran cache payload");
  }
  return { key: quranCacheKey(kind, number), kind, number, schemaVersion: QURAN_CACHE_SCHEMA_VERSION, savedAt, source: QURAN_TEXT_SOURCE, payload };
}

export function isValidQuranCacheRecord(record, kind, number) {
  return !!record &&
    record.key === quranCacheKey(kind, number) &&
    record.kind === kind &&
    record.number === number &&
    record.schemaVersion === QURAN_CACHE_SCHEMA_VERSION &&
    record.source?.provider === QURAN_TEXT_SOURCE.provider &&
    record.source?.edition === QURAN_TEXT_SOURCE.edition &&
    record.source?.endpoint === QURAN_TEXT_SOURCE.endpoint &&
    Number.isFinite(record.savedAt) &&
    !!record.payload &&
    Array.isArray(record.payload.ayahs) &&
    record.payload.ayahs.length > 0;
}
