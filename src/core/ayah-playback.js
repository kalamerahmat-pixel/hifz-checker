/**
 * Pure helpers for "play the correct ayah when a mistake is detected".
 * These only choose which ayah audio to play; they never change judging.
 */

export function resolveMistakePlaybackWord(words, index) {
  if (!Array.isArray(words) || !words.length) return null;
  const i = Number.isInteger(index) && index >= 0 && index < words.length ? index : 0;
  const target = words[i];
  if (!target) return null;
  let start = i;
  while (start > 0 && words[start - 1].su === target.su && words[start - 1].ay === target.ay) start--;
  return words[start];
}

export function buildAyahAudioUrl(word, reciterId = "ar.husary") {
  if (!word || !Number.isFinite(word.g)) return null;
  const safeReciter = /^[a-z0-9.-]+$/i.test(String(reciterId)) ? reciterId : "ar.husary";
  return `https://cdn.islamic.network/quran/audio/128/${safeReciter}/${word.g}.mp3`;
}
