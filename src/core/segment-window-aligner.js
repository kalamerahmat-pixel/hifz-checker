import { alignFinalizedTokens } from "./sequence-aligner.js";

/**
 * Find the best local expected-token window for one finalized ASR segment.
 * The search is deliberately bounded because a browser ASR segment has no
 * guaranteed word/ayah boundaries. Results are diagnostics, not a verdict.
 */
export function alignSegmentWindow(expectedTokens, recognizedTokens, startIndex = 0, tolerance = 3) {
  const expected = Array.isArray(expectedTokens) ? expectedTokens : [];
  const recognized = Array.isArray(recognizedTokens) ? recognizedTokens : [];
  const start = Math.max(0, Math.min(expected.length, Number.isInteger(startIndex) ? startIndex : 0));
  const wiggle = Math.max(0, Math.min(8, Number.isInteger(tolerance) ? tolerance : 3));
  if (!recognized.length) {
    return { startIndex: start, endIndex: start, ...alignFinalizedTokens([], []) };
  }

  const minLength = Math.max(1, recognized.length - wiggle);
  const maxLength = Math.min(expected.length - start, recognized.length + wiggle);
  let best = null;

  for (let length = minLength; length <= maxLength; length++) {
    const candidate = alignFinalizedTokens(expected.slice(start, start + length), recognized);
    const score = candidate.cost;
    if (!best || score < best.cost ||
      (score === best.cost && candidate.matched > best.matched) ||
      (score === best.cost && candidate.matched === best.matched && length < best.endIndex - start)) {
      best = { startIndex: start, endIndex: start + length, ...candidate };
    }
  }

  if (!best) {
    const fallback = alignFinalizedTokens(expected.slice(start, start + recognized.length), recognized);
    best = { startIndex: start, endIndex: Math.min(expected.length, start + recognized.length), ...fallback };
  }
  return best;
}
