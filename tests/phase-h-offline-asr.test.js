import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { classifyAsrError, canAttemptLoad } from "../src/core/asr-error-messages.js";
import { classifyAsrReview, REVIEW_CATEGORY, isSafeForJudgingEngine } from "../src/core/asr-judging-bridge.js";
import { alignFinalizedTokens } from "../src/core/sequence-aligner.js";
import { resampleToMono16k, TARGET_SAMPLE_RATE } from "../src/core/audio-resampler.js";
import { createLocalWhisperAdapter } from "../src/adapters/local-whisper-adapter.js";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("classifies common ASR errors into actionable messages", () => {
  assert.equal(classifyAsrError(new Error("NotAllowedError: permission denied")).code, "mic-permission");
  assert.equal(classifyAsrError(new Error("Requested device not found")).code, "mic-missing");
  assert.equal(classifyAsrError(new Error("AudioWorklet is unavailable")).code, "worklet");
  assert.equal(classifyAsrError(new Error("quota exceeded")).code, "low-memory");
  assert.equal(classifyAsrError(new Error("Failed to fetch local model")).code, "model-load");
  assert.equal(classifyAsrError(new Error("something odd")).code, "unknown");
});

test("low-memory and insecure-context guards are explicit", () => {
  assert.equal(canAttemptLoad({ deviceMemoryGb: 1 }).ok, false);
  assert.equal(canAttemptLoad({ isSecureContext: false }).ok, false);
  assert.equal(canAttemptLoad({ hasWebAssembly: false }).ok, false);
  assert.equal(canAttemptLoad({ deviceMemoryGb: 4 }).ok, true);
});

test("concurrent loadModel calls share one in-flight load", async () => {
  let calls = 0;
  const adapter = createLocalWhisperAdapter({
    pipelineFactory: async () => { calls++; await new Promise(r => setTimeout(r, 10)); return async () => ({ text: "الله" }); }
  });
  const [a, b] = await Promise.all([adapter.load(), adapter.load()]);
  assert.equal(calls, 1);
  assert.equal(a, "ready");
  assert.equal(b, "ready");
});

test("adapter reuses a ready model and dispose releases it", async () => {
  let calls = 0;
  const adapter = createLocalWhisperAdapter({ pipelineFactory: async () => { calls++; return async () => ({ text: "الله" }); } });
  await adapter.load();
  await adapter.load();
  assert.equal(calls, 1);
  adapter.dispose();
  assert.equal(adapter.status, "idle");
});

test("16 kHz resampling produces the expected length and rejects bad rates", () => {
  const input = new Float32Array(32000).fill(0.5);
  const out = resampleToMono16k(input, 32000);
  assert.equal(out.length, 16000);
  assert.equal(TARGET_SAMPLE_RATE, 16000);
  assert.throws(() => resampleToMono16k(input, 8000), /Unsupported source sample rate/);
  assert.throws(() => resampleToMono16k(new Float32Array(0), 16000), /non-empty/);
});

test("ASR review categories never mark a definite mistake", () => {
  const alignment = alignFinalizedTokens(["بسم", "الله", "الرحمن"], ["بسم", "رحمه", "الرحمن"]);
  const review = classifyAsrReview(alignment.operations);
  assert.equal(review.definiteMistake, false);
  assert.ok(review.items.every(item => item.definiteMistake === false));
  assert.equal(review.counts[REVIEW_CATEGORY.SUBSTITUTED], 1);
  assert.equal(review.counts[REVIEW_CATEGORY.CORRECT], 2);
});

test("low-confidence recognition becomes teacher-review uncertain", () => {
  const alignment = alignFinalizedTokens(["بسم", "الله"], ["بسم", "الله"]);
  const review = classifyAsrReview(alignment.operations, { confidence: 0.4 });
  assert.equal(review.lowConfidence, true);
  assert.equal(review.counts[REVIEW_CATEGORY.LOW_CONFIDENCE], 2);
  assert.equal(review.requiresTeacherReview, true);
});

test("a fully missing ayah is classified as skipped-ayah for review only", () => {
  const alignment = alignFinalizedTokens(["بسم", "الله"], []);
  const review = classifyAsrReview(alignment.operations, { ayahWordCount: 2 });
  assert.equal(review.skippedAyah, true);
  assert.equal(review.counts[REVIEW_CATEGORY.SKIPPED_AYAH], 2);
  assert.equal(review.requiresTeacherReview, true);
});

test("the bridge is explicitly not wired to the judging engine", async () => {
  assert.equal(isSafeForJudgingEngine(), false);
  const html = await read("index.html");
  // index.html must not import the bridge into the judging path.
  assert.equal(/asr-judging-bridge/.test(html), false);
});

test("offline UI has retry/recovery controls and error messaging", async () => {
  const html = await read("index.html");
  assert.ok(html.includes("asr-error-messages.js"));
  assert.ok(html.includes("classifyAsrError"));
  assert.ok(html.includes("Retry"));
});
