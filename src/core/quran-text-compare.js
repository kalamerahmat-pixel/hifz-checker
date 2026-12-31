/**
 * Exact comparison between two Quran text payloads.
 * This does not certify either source; it reports differences without
 * normalizing, rewriting, or silently accepting Arabic text variants.
 */
function indexAyahs(payload, label) {
  if (!payload || !Array.isArray(payload.ayahs)) {
    throw new TypeError(label + " payload must contain an ayahs array");
  }
  const indexed = new Map();
  for (const [index, ayah] of payload.ayahs.entries()) {
    const surah = ayah?.surah?.number;
    const numberInSurah = ayah?.numberInSurah;
    if (!Number.isInteger(surah) || surah < 1 || surah > 114 ||
        !Number.isInteger(numberInSurah) || numberInSurah < 1 ||
        typeof ayah?.text !== "string" || !ayah.text.length) {
      throw new TypeError(label + " has an invalid ayah at index " + index);
    }
    const key = surah + ":" + numberInSurah;
    if (indexed.has(key)) throw new TypeError(label + " contains duplicate ayah " + key);
    indexed.set(key, ayah.text);
  }
  return indexed;
}

export function compareQuranTextSources(referencePayload, candidatePayload) {
  const reference = indexAyahs(referencePayload, "Reference");
  const candidate = indexAyahs(candidatePayload, "Candidate");
  const missing = [];
  const extra = [];
  const different = [];

  for (const [key, referenceText] of reference) {
    if (!candidate.has(key)) missing.push(key);
    else if (candidate.get(key) !== referenceText) {
      different.push({ ayah: key, referenceText, candidateText: candidate.get(key) });
    }
  }
  for (const key of candidate.keys()) {
    if (!reference.has(key)) extra.push(key);
  }
  return Object.freeze({
    identical: missing.length === 0 && extra.length === 0 && different.length === 0,
    referenceAyahCount: reference.size,
    candidateAyahCount: candidate.size,
    missing,
    extra,
    different
  });
}
