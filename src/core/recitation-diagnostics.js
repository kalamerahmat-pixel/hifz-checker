/**
 * Advisory recitation diagnostics derived from a finalized alignment.
 *
 * Speech recognition can mishear Arabic, so these verdicts are review hints,
 * never confirmed tajweed or memorization rulings. They do not modify the
 * authoritative word-by-word judgement in the app.
 */

const VERDICT = Object.freeze({
  MATCHED: "matched",
  SKIPPED: "skipped",
  SUBSTITUTION: "substitution",
  EXTRA: "extra"
});

/**
 * Convert one alignment operation list into per-word advisory verdicts.
 * @param {Array<{type:string, expected:string|null, recognized:string|null}>} operations
 */
export function classifyRecitationDiagnostics(operations) {
  const list = Array.isArray(operations) ? operations : [];
  const verdicts = list.map(operation => {
    const type = operation?.type;
    if (type === "matched") {
      return { verdict: VERDICT.MATCHED, expected: operation.expected, recognized: operation.recognized, confidence: "high" };
    }
    if (type === "missing") {
      return { verdict: VERDICT.SKIPPED, expected: operation.expected, recognized: null, confidence: "medium" };
    }
    if (type === "substitution") {
      return { verdict: VERDICT.SUBSTITUTION, expected: operation.expected, recognized: operation.recognized, confidence: "medium" };
    }
    if (type === "unexpected") {
      return { verdict: VERDICT.EXTRA, expected: null, recognized: operation.recognized, confidence: "low" };
    }
    return { verdict: VERDICT.EXTRA, expected: null, recognized: null, confidence: "low" };
  });

  const counts = {
    matched: 0,
    skipped: 0,
    substitution: 0,
    extra: 0
  };
  for (const item of verdicts) counts[item.verdict] += 1;

  return {
    verdicts,
    counts,
    // A missing word can be a real skip or an ASR omission; only a consecutive
    // run of missing words raises the hint to a stronger (still advisory) level.
    hasConsecutiveSkips: hasConsecutiveVerdict(verdicts, VERDICT.SKIPPED),
    advisory: true
  };
}

function hasConsecutiveVerdict(verdicts, verdict) {
  let run = 0;
  for (const item of verdicts) {
    run = item.verdict === verdict ? run + 1 : 0;
    if (run >= 2) return true;
  }
  return false;
}

/**
 * Build a compact, human-readable diagnostic string for the UI dataset.
 */
export function formatRecitationDiagnostics(diagnostics) {
  const counts = diagnostics?.counts ?? {};
  return [
    `matched:${counts.matched ?? 0}`,
    `skipped:${counts.skipped ?? 0}`,
    `substitution:${counts.substitution ?? 0}`,
    `extra:${counts.extra ?? 0}`,
    `advisory:true`
  ].join(";");
}
