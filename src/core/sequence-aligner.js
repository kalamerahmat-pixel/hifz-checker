import { normalizeArabicToken } from "./arabic-normalization.js";

/**
 * Align one finalized ASR token sequence against expected Quran tokens.
 *
 * This is an offline diagnostic helper, not an automatic tajweed judge.
 * It uses exact normalized equality only. Interim ASR hypotheses should not
 * be passed here; callers must wait for finalized recognition segments.
 *
 * Costs: exact match 0, missing expected token 1, unexpected ASR token 1,
 * substitution 2. Ties prefer exact matches, then a one-token substitution, then missing, then unexpected.
 */
export function alignFinalizedTokens(expectedTokens, recognizedTokens) {
  const expected = expectedTokens.map(normalizeArabicToken).filter(Boolean);
  const recognized = recognizedTokens.map(normalizeArabicToken).filter(Boolean);
  const rows = expected.length + 1;
  const cols = recognized.length + 1;
  const cost = Array.from({ length: rows }, () => Array(cols).fill(0));
  const step = Array.from({ length: rows }, () => Array(cols).fill(null));

  for (let i = 1; i < rows; i++) {
    cost[i][0] = i;
    step[i][0] = "missing";
  }
  for (let j = 1; j < cols; j++) {
    cost[0][j] = j;
    step[0][j] = "unexpected";
  }

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      if (expected[i - 1] === recognized[j - 1]) {
        cost[i][j] = cost[i - 1][j - 1];
        step[i][j] = "matched";
        continue;
      }

      const choices = [
        { value: cost[i - 1][j - 1] + 2, action: "substitution", priority: 0 },
        { value: cost[i - 1][j] + 1, action: "missing", priority: 1 },
        { value: cost[i][j - 1] + 1, action: "unexpected", priority: 2 }
      ].sort((a, b) => a.value - b.value || a.priority - b.priority);

      cost[i][j] = choices[0].value;
      step[i][j] = choices[0].action;
    }
  }

  const operations = [];
  let i = expected.length;
  let j = recognized.length;

  while (i > 0 || j > 0) {
    const action = step[i][j];
    if (action === "matched") {
      operations.push({ type: "matched", expected: expected[i - 1], recognized: recognized[j - 1] });
      i--;
      j--;
    } else if (action === "missing") {
      operations.push({ type: "missing", expected: expected[i - 1], recognized: null });
      i--;
    } else if (action === "unexpected") {
      operations.push({ type: "unexpected", expected: null, recognized: recognized[j - 1] });
      j--;
    } else if (action === "substitution") {
      operations.push({ type: "substitution", expected: expected[i - 1], recognized: recognized[j - 1] });
      i--;
      j--;
    } else {
      throw new Error("Invalid alignment state");
    }
  }

  operations.reverse();
  return {
    operations,
    matched: operations.filter(item => item.type === "matched").length,
    missing: operations.filter(item => item.type === "missing").length,
    unexpected: operations.filter(item => item.type === "unexpected").length,
    substitutions: operations.filter(item => item.type === "substitution").length,
    cost: cost[expected.length][recognized.length]
  };
}
