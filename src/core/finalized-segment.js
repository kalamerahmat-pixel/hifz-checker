import { tokenizeArabic } from "./arabic-normalization.js";

/**
 * Return normalized tokens only for a finalized SpeechRecognition result.
 * Interim hypotheses are volatile and must never be counted as mistakes.
 */
export function finalizedArabicTokens(result) {
  if (!result || result.isFinal !== true) return null;
  const transcript = result[0]?.transcript ?? "";
  return tokenizeArabic(transcript);
}
