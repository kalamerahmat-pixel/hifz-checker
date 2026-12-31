import { normalizeArabicToken } from "./arabic-normalization.js";

const KEY_SEPARATOR = "\u001f";

/**
 * Build a compact 3-token lookup over all supplied Quran ayahs.
 * Pass immutable reference text tokens; this index is only for lookup and
 * never rewrites or exports the Quran source text.
 */
export function createAyahPhraseIndex(ayahs, options = {}) {
  const minimumRun = Math.max(2, Math.min(8, Number.isInteger(options.minimumRun) ? options.minimumRun : 3));
  const records = [];
  const gramMap = new Map();

  for (const ayah of Array.isArray(ayahs) ? ayahs : []) {
    const tokens = (Array.isArray(ayah.tokens) ? ayah.tokens : [])
      .map(normalizeArabicToken).filter(Boolean);
    const record = { surah: ayah.surah, ayah: ayah.ayah, tokens };
    records.push(record);
    for (let i = 0; i <= tokens.length - minimumRun; i++) {
      const key = tokens.slice(i, i + minimumRun).join(KEY_SEPARATOR);
      if (!gramMap.has(key)) gramMap.set(key, []);
      gramMap.get(key).push({ record, offset: i });
    }
  }

  return Object.freeze({ minimumRun, records, gramMap });
}

/**
 * Find exact contiguous phrase matches in a prebuilt full-Quran index.
 * Results are hints for human review, not a recitation or tajweed verdict.
 */
export function searchAyahPhraseIndex(currentAyah, index, recognizedTokens) {
  const recognized = (Array.isArray(recognizedTokens) ? recognizedTokens : [])
    .map(normalizeArabicToken).filter(Boolean);
  const minimumRun = index?.minimumRun ?? 3;
  if (!index?.gramMap || recognized.length < minimumRun) {
    return { detected: false, ambiguous: false, bestMatch: null, candidates: [], minimumRun };
  }

  const currentKey = currentAyah ? `${currentAyah.surah}:${currentAyah.ayah}` : null;
  const bestByAyah = new Map();

  for (let i = 0; i <= recognized.length - minimumRun; i++) {
    const key = recognized.slice(i, i + minimumRun).join(KEY_SEPARATOR);
    for (const hit of index.gramMap.get(key) ?? []) {
      const record = hit.record;
      const recordKey = `${record.surah}:${record.ayah}`;
      if (recordKey === currentKey) continue;

      let length = minimumRun;
      while (i + length < recognized.length &&
        hit.offset + length < record.tokens.length &&
        recognized[i + length] === record.tokens[hit.offset + length]) length++;

      const previous = bestByAyah.get(recordKey);
      if (!previous || length > previous.matchedWords) {
        bestByAyah.set(recordKey, {
          surah: record.surah,
          ayah: record.ayah,
          matchedWords: length,
          phrase: recognized.slice(i, i + length)
        });
      }
    }
  }

  const candidates = [...bestByAyah.values()]
    .filter(hit => hit.matchedWords >= minimumRun)
    .sort((a, b) => b.matchedWords - a.matchedWords || a.surah - b.surah || a.ayah - b.ayah);
  const bestMatch = candidates[0] ?? null;
  return {
    detected: Boolean(bestMatch),
    ambiguous: Boolean(bestMatch && candidates.filter(hit => hit.matchedWords === bestMatch.matchedWords).length > 1),
    bestMatch,
    candidates,
    minimumRun
  };
}
