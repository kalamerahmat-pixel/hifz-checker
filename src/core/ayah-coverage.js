/**
 * Evaluate coverage of one ayah after its expected words are finalized.
 * This reports omissions only; it does not infer tajweed or pronunciation.
 */
export function evaluateAyahCoverage(words) {
  const missing = words.filter(word => !word.hit && !word.letters);
  const consecutiveMissing = missing.some(word => {
    const index = words.indexOf(word);
    return index > 0 && !words[index - 1].hit && !words[index - 1].letters;
  });
  const ratio = words.length ? missing.length / words.length : 0;
  return {
    total: words.length,
    missing,
    missingCount: missing.length,
    missingRatio: ratio,
    hasConsecutiveMissing: consecutiveMissing,
    shouldFlag: missing.length > 0 && (consecutiveMissing || ratio > 0.3),
    isLikelySkipped: missing.length > 0 && ratio > 0.8
  };
}
