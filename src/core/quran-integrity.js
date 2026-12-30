/**
 * Structural integrity checks for AlQuran Cloud quran-simple payloads.
 * This validates identifiers, ordering and non-empty Arabic text; it does not
 * independently authenticate the Quran text against a printed mushaf.
 */

// Canonical ayah counts per surah (1–114). These structural counts detect
// truncated or overlong complete-surah payloads; they do not authenticate text.
export const QURAN_SURAH_AYAH_COUNTS = Object.freeze([
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128,
  111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30,
  73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52,
  52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17,
  19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4,
  7, 3, 6, 3, 5, 4, 5, 6
]);

export const QURAN_SURAH_GLOBAL_STARTS = Object.freeze(
  QURAN_SURAH_AYAH_COUNTS.reduce((starts, count, index) => {
    starts.push(index === 0 ? 1 : starts[index - 1] + QURAN_SURAH_AYAH_COUNTS[index - 1]);
    return starts;
  }, [])
);

export function validateQuranPayload(data, { surahNumber = null } = {}) {
  if (!data || !Array.isArray(data.ayahs) || data.ayahs.length === 0) {
    throw new Error("Quran payload has no ayahs");
  }

  let previousGlobal = null;
  let previousSurah = null;
  let previousAyahInSurah = null;

  for (const [index, ayah] of data.ayahs.entries()) {
    const surah = ayah?.surah?.number;
    const ayahInSurah = ayah?.numberInSurah;
    const global = ayah?.number;
    const text = typeof ayah?.text === "string" ? ayah.text.trim() : "";

    if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
      throw new Error(`Invalid surah number at ayah index ${index}`);
    }
    if (!Number.isInteger(ayahInSurah) || ayahInSurah < 1) {
      throw new Error(`Invalid ayah number in surah at index ${index}`);
    }
    if (Number.isInteger(surah) && surah >= 1 && surah <= 114 && Number.isInteger(ayahInSurah) && ayahInSurah > QURAN_SURAH_AYAH_COUNTS[surah - 1]) {
      throw new Error(`Ayah number exceeds surah ${surah} limit at index ${index}`);
    }
    if (!Number.isInteger(global) || global < 1) {
      throw new Error(`Invalid global ayah number at index ${index}`);
    }
    const expectedGlobal = QURAN_SURAH_GLOBAL_STARTS[surah - 1] + ayahInSurah - 1;
    if (global !== expectedGlobal) {
      throw new Error(`Global ayah number mismatch at index ${index}: expected ${expectedGlobal}, got ${global}`);
    }
    if (!text) throw new Error(`Empty Quran text at index ${index}`);
    if (surahNumber != null && surah !== surahNumber) {
      throw new Error(`Unexpected surah number at index ${index}`);
    }

    if (previousGlobal != null && global !== previousGlobal + 1) {
      throw new Error(`Global ayah sequence break at index ${index}`);
    }
    if (previousSurah === surah && ayahInSurah !== previousAyahInSurah + 1) {
      throw new Error(`Ayah sequence break in surah ${surah}`);
    }
    if (previousSurah != null && surah < previousSurah) {
      throw new Error(`Surah order moved backwards at index ${index}`);
    }
    if (previousSurah != null && surah > previousSurah && ayahInSurah !== 1) {
      throw new Error(`New surah does not start at ayah 1 at index ${index}`);
    }

    previousGlobal = global;
    previousSurah = surah;
    previousAyahInSurah = ayahInSurah;
  }

  if (surahNumber != null) {
    const expectedCount = QURAN_SURAH_AYAH_COUNTS[surahNumber - 1];
    if (!expectedCount) throw new Error("Invalid expected surah number");
    if (data.ayahs.length !== expectedCount) {
      throw new Error(`Surah ${surahNumber} has ${data.ayahs.length} ayahs; expected ${expectedCount}`);
    }
    if (data.ayahs[0].numberInSurah !== 1) {
      throw new Error(`Complete surah ${surahNumber} does not begin at ayah 1`);
    }
  }

  return data.ayahs;
}
