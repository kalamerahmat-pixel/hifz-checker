import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { alignFinalizedTokens } from "../src/core/sequence-aligner.js";
import {
  classifyRecitationDiagnostics,
  formatRecitationDiagnostics
} from "../src/core/recitation-diagnostics.js";

test("classifies a fully matching alignment as all matched", () => {
  const alignment = alignFinalizedTokens(["بسم", "الله", "الرحمن"], ["بسم", "الله", "الرحمن"]);
  const result = classifyRecitationDiagnostics(alignment.operations);
  assert.equal(result.counts.matched, 3);
  assert.equal(result.counts.skipped, 0);
  assert.equal(result.counts.substitution, 0);
  assert.equal(result.counts.extra, 0);
  assert.equal(result.advisory, true);
});

test("reports a skipped expected word as an advisory skip", () => {
  const alignment = alignFinalizedTokens(["بسم", "الله", "الرحمن", "الرحيم"], ["بسم", "الله", "الرحيم"]);
  const result = classifyRecitationDiagnostics(alignment.operations);
  assert.equal(result.counts.skipped, 1);
  assert.equal(result.counts.matched, 3);
  const skipped = result.verdicts.find(item => item.verdict === "skipped");
  assert.equal(skipped.expected, "الرحمن");
  assert.equal(skipped.confidence, "medium");
});

test("reports a substituted word as an advisory mispronunciation hint", () => {
  const alignment = alignFinalizedTokens(["بسم", "الله", "الرحمن"], ["بسم", "رحمه", "الرحمن"]);
  const result = classifyRecitationDiagnostics(alignment.operations);
  assert.equal(result.counts.substitution, 1);
  assert.equal(result.counts.matched, 2);
  const sub = result.verdicts.find(item => item.verdict === "substitution");
  assert.equal(sub.expected, "الله");
  assert.equal(sub.recognized, "رحمه");
  assert.equal(sub.confidence, "medium");
});

test("reports an extra recognized token as a low-confidence extra", () => {
  const alignment = alignFinalizedTokens(["الله", "الرحمن"], ["الله", "الله", "الرحمن"]);
  const result = classifyRecitationDiagnostics(alignment.operations);
  assert.equal(result.counts.extra, 1);
  assert.equal(result.verdicts.find(item => item.verdict === "extra").confidence, "low");
});

test("flags consecutive skips but not a single skip", () => {
  const single = classifyRecitationDiagnostics(alignFinalizedTokens(["ا", "ب", "ج"], ["ا", "ج"]).operations);
  assert.equal(single.hasConsecutiveSkips, false);
  const double = classifyRecitationDiagnostics(alignFinalizedTokens(["ا", "ب", "ج", "د"], ["ا", "د"]).operations);
  assert.equal(double.hasConsecutiveSkips, true);
});

test("handles empty and malformed input safely", () => {
  const empty = classifyRecitationDiagnostics([]);
  assert.deepEqual(empty.counts, { matched: 0, skipped: 0, substitution: 0, extra: 0 });
  assert.equal(empty.advisory, true);
  const malformed = classifyRecitationDiagnostics(undefined);
  assert.equal(malformed.verdicts.length, 0);
  const unknown = classifyRecitationDiagnostics([{ type: "weird" }]);
  assert.equal(unknown.counts.extra, 1);
});

test("formats a compact advisory diagnostic string", () => {
  const result = classifyRecitationDiagnostics(alignFinalizedTokens(["ا", "ب", "ج"], ["ا", "ج"]).operations);
  const text = formatRecitationDiagnostics(result);
  assert.equal(text, "matched:2;skipped:1;substitution:0;extra:0;advisory:true");
});

test("index.html wires diagnostics into the dataset only, not the judging path", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes("recitation-diagnostics.js"));
  assert.ok(html.includes("$('heard').dataset.diagnostics=formatRecitationDiagnostics("));
  // The diagnostics import must not replace the authoritative matcher calls.
  assert.ok(html.includes("function check(t,unsure)"));
  assert.ok(html.includes("function track(t,unsure)"));
  assert.ok(html.includes("function judge(limit)"));
});
