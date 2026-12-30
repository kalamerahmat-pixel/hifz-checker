/**
 * Structural integrity checks for AlQuran Cloud quran-simple payloads.
 * This validates identifiers, ordering and non-empty Arabic text; it does not
 * independently authenticate the Quran text against a printed mushaf.
 */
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
    if (!Number.isInteger(global) || global < 1) {
      throw new Error(`Invalid global ayah number at index ${index}`);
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

  return data.ayahs;
}
