/**
 * Safe bridge between offline ASR transcripts and Hifz review.
 *
 * Raw ASR output is NEVER fed into the production judging engine. This module
 * classifies alignment results into review categories and marks anything
 * uncertain as requiring teacher review, never as a definite mistake.
 */

export const REVIEW_CATEGORY = Object.freeze({
  CORRECT: "correctly-recognized",
  MISSING: "missing-word",
  EXTRA: "extra-word",
  SUBSTITUTED: "substituted-word",
  SKIPPED_AYAH: "skipped-ayah",
  LOW_CONFIDENCE: "low-confidence",
  UNCERTAIN: "uncertain-teacher-review"
});

const CONFIDENCE_THRESHOLD = 0.75;

export function classifyAsrReview(operations, { confidence = null, ayahWordCount = 0 } = {}) {
  const list = Array.isArray(operations) ? operations : [];
  const lowConfidence = typeof confidence === "number" && confidence < CONFIDENCE_THRESHOLD;
  const items = list.map(op => {
    const type = op?.type;
    if (type === "matched") return { category: lowConfidence ? REVIEW_CATEGORY.LOW_CONFIDENCE : REVIEW_CATEGORY.CORRECT, expected: op.expected, recognized: op.recognized, definiteMistake: false };
    if (type === "missing") return { category: lowConfidence ? REVIEW_CATEGORY.UNCERTAIN : REVIEW_CATEGORY.MISSING, expected: op.expected, recognized: null, definiteMistake: false };
    if (type === "unexpected") return { category: REVIEW_CATEGORY.EXTRA, expected: null, recognized: op.recognized, definiteMistake: false };
    if (type === "substitution") return { category: lowConfidence ? REVIEW_CATEGORY.UNCERTAIN : REVIEW_CATEGORY.SUBSTITUTED, expected: op.expected, recognized: op.recognized, definiteMistake: false };
    return { category: REVIEW_CATEGORY.UNCERTAIN, expected: null, recognized: null, definiteMistake: false };
  });

  const missingCount = items.filter(i => i.category === REVIEW_CATEGORY.MISSING).length;
  const skippedAyah = ayahWordCount > 0 && missingCount >= ayahWordCount;
  if (skippedAyah) {
    for (const item of items) if (item.category === REVIEW_CATEGORY.MISSING) item.category = REVIEW_CATEGORY.SKIPPED_AYAH;
  }

  const counts = {};
  for (const item of items) counts[item.category] = (counts[item.category] || 0) + 1;

  return {
    items,
    counts,
    skippedAyah,
    lowConfidence,
    requiresTeacherReview: items.some(i => i.category === REVIEW_CATEGORY.UNCERTAIN || i.category === REVIEW_CATEGORY.LOW_CONFIDENCE || i.category === REVIEW_CATEGORY.SKIPPED_AYAH),
    // No automated category is ever a confirmed recitation mistake.
    definiteMistake: false
  };
}

export function isSafeForJudgingEngine() {
  return false;
}
