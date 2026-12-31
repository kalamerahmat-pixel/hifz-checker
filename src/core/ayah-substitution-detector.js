import { normalizeArabicToken } from "./arabic-normalization.js";

/**
 * Detect whether a finalized recognized phrase may belong to another ayah.
 * Exact normalized token runs only; this is a review hint, never proof of
 * intentional verse substitution. Supply candidate ayahs from the selected
 * Quran reference, not from an unverified transcript.
 */
export function detectPossibleAyahSubstitution(currentAyah, candidateAyahs, recognizedTokens, options = {}) {
  const minimumRun = Math.max(2, Math.min(8, Number.isInteger(options.minimumRun) ? options.minimumRun : 3));
  const currentKey = currentAyah ? `${currentAyah.surah}:${currentAyah.ayah}` : null;
  const recognized = (Array.isArray(recognizedTokens) ? recognizedTokens : []).map(normalizeArabicToken).filter(Boolean);
  const candidates = Array.isArray(candidateAyahs) ? candidateAyahs : [];
  const hits = [];

  for (const candidate of candidates) {
    if (!candidate || !Array.isArray(candidate.tokens)) continue;
    const key = `${candidate.surah}:${candidate.ayah}`;
    if (key === currentKey) continue;
    const tokens = candidate.tokens.map(normalizeArabicToken).filter(Boolean);
    let longest = 0;
    let phrase = [];
    for (let i = 0; i < recognized.length; i++) {
      for (let j = 0; j < tokens.length; j++) {
        let length = 0;
        while (i + length < recognized.length && j + length < tokens.length &&
          recognized[i + length] === tokens[j + length]) length++;
        if (length > longest) {
          longest = length;
          phrase = recognized.slice(i, i + length);
        }
      }
    }
    if (longest >= minimumRun) {
      hits.push({ surah: candidate.surah, ayah: candidate.ayah, matchedWords: longest, phrase });
    }
  }

  hits.sort((a, b) => b.matchedWords - a.matchedWords || a.surah - b.surah || a.ayah - b.ayah);
  const top = hits[0] ?? null;
  const tied = top ? hits.filter(hit => hit.matchedWords === top.matchedWords) : [];
  return {
    detected: Boolean(top),
    ambiguous: tied.length > 1,
    bestMatch: top,
    candidates: hits,
    minimumRun
  };
}
