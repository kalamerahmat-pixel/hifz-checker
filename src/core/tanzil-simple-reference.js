import { QURAN_SURAH_AYAH_COUNTS } from "./quran-integrity.js";

export const TANZIL_SIMPLE_SOURCE = Object.freeze({
  provider: "Tanzil Project",
  edition: "quran-simple",
  version: "1.1",
  script: "Simple",
  riwayah: "Hafs",
  sourceUrl: "https://tanzil.net/download/",
  sourceFile: "data/quran-simple.txt",
  expectedAyahCount: 6236,
  expectedSurahCount: 114,
  uploadedFileSha256: "c8c2ea9e004cf3f4b7afc5ba00de859556f4ed09bd9cf5d1bc79e877406ef678"
});

/**
 * Parse Tanzil's pipe-delimited Simple text. Complete-reference validation is
 * the default; partial mode is intended only for isolated parser unit fixtures.
 */
export function parseTanzilSimpleText(sourceText, { requireComplete = true } = {}) {
  if (typeof sourceText !== "string" || !sourceText.length) {
    throw new TypeError("Tanzil source must be a non-empty string");
  }

  const ayahs = [];
  const seen = new Set();
  let previousSurah = 0;
  let previousAyah = 0;

  for (const [lineIndex, rawLine] of sourceText.split(/\r?\n/).entries()) {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (!line || line.startsWith("#")) continue;

    const first = line.indexOf("|");
    const second = first < 0 ? -1 : line.indexOf("|", first + 1);
    if (first < 1 || second < 0) {
      throw new Error("Malformed Tanzil record at line " + (lineIndex + 1));
    }

    const surah = Number(line.slice(0, first));
    const numberInSurah = Number(line.slice(first + 1, second));
    const text = line.slice(second + 1);
    if (!Number.isInteger(surah) || surah < 1 || surah > 114 ||
        !Number.isInteger(numberInSurah) || numberInSurah < 1 || !text) {
      throw new Error("Invalid Tanzil record at line " + (lineIndex + 1));
    }

    const expectedCount = QURAN_SURAH_AYAH_COUNTS[surah - 1];
    if (numberInSurah > expectedCount) {
      throw new Error("Ayah exceeds surah limit at line " + (lineIndex + 1));
    }

    const key = surah + ":" + numberInSurah;
    if (seen.has(key)) throw new Error("Duplicate Tanzil ayah " + key);
    if (surah < previousSurah ||
        (surah === previousSurah && numberInSurah !== previousAyah + 1) ||
        (surah > previousSurah && numberInSurah !== 1)) {
      throw new Error("Tanzil ayah sequence break at " + key);
    }

    seen.add(key);
    ayahs.push({
      number: ayahs.length + 1,
      numberInSurah,
      text,
      surah: { number: surah }
    });
    previousSurah = surah;
    previousAyah = numberInSurah;
  }

  if (requireComplete && ayahs.length !== TANZIL_SIMPLE_SOURCE.expectedAyahCount) {
    throw new Error("Tanzil source has " + ayahs.length + " ayahs; expected " +
      TANZIL_SIMPLE_SOURCE.expectedAyahCount);
  }
  if (requireComplete && (previousSurah !== TANZIL_SIMPLE_SOURCE.expectedSurahCount ||
      previousAyah !== QURAN_SURAH_AYAH_COUNTS[113])) {
    throw new Error("Tanzil source does not end at surah 114's final ayah");
  }

  return Object.freeze({
    source: TANZIL_SIMPLE_SOURCE,
    ayahs: Object.freeze(ayahs)
  });
}
