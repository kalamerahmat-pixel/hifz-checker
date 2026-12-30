import { normalizeArabicToken } from "./arabic-normalization.js";

export function tokenizeArabicForAsr(text) {
  if (typeof text !== "string") throw new TypeError("ASR text must be a string");
  return text.split(/\s+/).map(normalizeArabicToken).filter(Boolean);
}

// Levenshtein alignment at token level. Substitutions, deletions and insertions
// are reported separately so a model cannot hide skipped words behind one score.
export function evaluateAsrTranscript(referenceText, hypothesisText) {
  const reference = tokenizeArabicForAsr(referenceText);
  const hypothesis = tokenizeArabicForAsr(hypothesisText);
  const rows = reference.length + 1;
  const cols = hypothesis.length + 1;
  const dp = Array.from({ length: rows }, () => Array(cols).fill(null));
  dp[0][0] = { cost: 0, op: null };
  for (let i = 1; i < rows; i++) dp[i][0] = { cost: i, op: "deletion" };
  for (let j = 1; j < cols; j++) dp[0][j] = { cost: j, op: "insertion" };

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      if (reference[i - 1] === hypothesis[j - 1]) {
        dp[i][j] = { cost: dp[i - 1][j - 1].cost, op: "match" };
      } else {
        const candidates = [
          { cost: dp[i - 1][j - 1].cost + 1, op: "substitution", priority: 0 },
          { cost: dp[i - 1][j].cost + 1, op: "deletion", priority: 1 },
          { cost: dp[i][j - 1].cost + 1, op: "insertion", priority: 2 }
        ];
        candidates.sort((a, b) => a.cost - b.cost || a.priority - b.priority);
        dp[i][j] = candidates[0];
      }
    }
  }

  const counts = { matches: 0, substitutions: 0, deletions: 0, insertions: 0 };
  const operations = [];
  let i = reference.length, j = hypothesis.length;
  while (i > 0 || j > 0) {
    const op = dp[i][j].op;
    if (op === "match") {
      counts.matches++;
      operations.push({ type: op, reference: reference[i - 1], hypothesis: hypothesis[j - 1] });
      i--; j--;
    } else if (op === "substitution") {
      counts.substitutions++;
      operations.push({ type: op, reference: reference[i - 1], hypothesis: hypothesis[j - 1] });
      i--; j--;
    } else if (op === "deletion") {
      counts.deletions++;
      operations.push({ type: op, reference: reference[i - 1], hypothesis: null });
      i--;
    } else if (op === "insertion") {
      counts.insertions++;
      operations.push({ type: op, reference: null, hypothesis: hypothesis[j - 1] });
      j--;
    } else {
      throw new Error("Invalid ASR alignment state");
    }
  }
  operations.reverse();
  const errors = counts.substitutions + counts.deletions + counts.insertions;
  const referenceWords = reference.length;
  return {
    ...counts,
    errors,
    referenceWords,
    hypothesisWords: hypothesis.length,
    wer: referenceWords === 0 ? (hypothesis.length === 0 ? 0 : 1) : errors / referenceWords,
    operations
  };
}
