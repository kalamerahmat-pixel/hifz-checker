import test from "node:test";
import assert from "node:assert/strict";
import { describeOfflineAsrCapability, validateOfflineAsrResult, OFFLINE_ASR_STATUS } from "../src/core/offline-asr-contract.js";

test("does not claim offline recognition without a local runtime", () => {
  assert.deepEqual(describeOfflineAsrCapability(), {
    status: OFFLINE_ASR_STATUS.UNAVAILABLE, canStart: false, trustedForQuran: false
  });
});

test("requires a model before recognition can start", () => {
  assert.equal(describeOfflineAsrCapability({ runtimeAvailable: true }).status, OFFLINE_ASR_STATUS.MODEL_REQUIRED);
});

test("separates engine readiness from Quran validation", () => {
  const unvalidated = describeOfflineAsrCapability({ runtimeAvailable: true, modelAvailable: true });
  assert.equal(unvalidated.canStart, true);
  assert.equal(unvalidated.trustedForQuran, false);
  const validated = describeOfflineAsrCapability({ runtimeAvailable: true, modelAvailable: true, modelValidatedForQuran: true });
  assert.equal(validated.trustedForQuran, true);
});

test("accepts only structured token results", () => {
  assert.deepEqual(validateOfflineAsrResult({ text: "بسم الله", tokens: ["بسم", "الله"], isFinal: true }), {
    text: "بسم الله", tokens: ["بسم", "الله"], isFinal: true, source: "offline"
  });
  assert.throws(() => validateOfflineAsrResult({ text: "بسم", tokens: [1] }));
});
