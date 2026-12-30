import test from "node:test";
import assert from "node:assert/strict";
import { validateAsrDataset, validateAsrDatasetEntry } from "../src/core/asr-dataset.js";

const validEntry = {
  id: "sample_001",
  referenceText: "بسم الله",
  hypothesisText: "بسم الله",
  condition: { noise: "quiet", pace: "normal", microphone: "phone-mic" },
  review: { referenceVerified: true, reviewerRole: "qualified-reviewer", consentRecorded: true }
};

test("accepts a reviewed, consented, anonymized entry", () => {
  assert.equal(validateAsrDatasetEntry(validEntry).valid, true);
});

test("rejects unverified transcripts and missing consent", () => {
  const result = validateAsrDatasetEntry({
    ...validEntry,
    review: { referenceVerified: false, reviewerRole: "reviewer", consentRecorded: false }
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(x => x.includes("human-verified")));
  assert.ok(result.errors.some(x => x.includes("consent")));
});

test("rejects personal identifying fields", () => {
  assert.equal(validateAsrDatasetEntry({ ...validEntry, reciterName: "Example" }).valid, false);
});

test("detects duplicate ids across a dataset", () => {
  const result = validateAsrDataset([validEntry, { ...validEntry }]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(x => x.includes("duplicate id")));
});

test("rejects invalid condition metadata", () => {
  assert.equal(validateAsrDatasetEntry({
    ...validEntry, condition: { noise: "unknown", pace: "normal", microphone: "phone" }
  }).valid, false);
});
