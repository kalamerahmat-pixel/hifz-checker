import test from "node:test";
import assert from "node:assert/strict";
import { ASR_MODEL_CANDIDATES, getPrimaryBrowserAsrCandidate } from "../src/core/asr-model-candidates.js";

test("selects only the documented browser prototype candidate", () => {
  const candidate = getPrimaryBrowserAsrCandidate();
  assert.equal(candidate.id, "onnx-community/whisper-base-ar-quran-ONNX");
  assert.equal(candidate.status, "local-package-manifest-defined-not-installed");
  assert.equal(candidate.license, "apache-2.0");
});

test("does not promote research candidates to production", () => {
  assert.ok(ASR_MODEL_CANDIDATES.every(candidate => candidate.status !== "production"));
});

test("records quantized model weight footprint", () => {
  const candidate = getPrimaryBrowserAsrCandidate();
  const total = candidate.quantizedEncoderApproxMb + candidate.quantizedDecoderApproxMb;
  assert.ok(Math.abs(total - 97.8) < 1e-9);
});
