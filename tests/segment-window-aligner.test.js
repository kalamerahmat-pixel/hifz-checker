import test from "node:test";
import assert from "node:assert/strict";
import { alignSegmentWindow } from "../src/core/segment-window-aligner.js";

test("finds a missing expected word while retaining later exact matches", () => {
  const result = alignSegmentWindow(
    ["بسم", "الله", "الرحمن", "الرحيم", "مالك"],
    ["بسم", "الله", "الرحيم"],
    0,
    2
  );
  assert.equal(result.matched, 3);
  assert.equal(result.missing, 1);
  assert.equal(result.endIndex, 4);
});

test("identifies an extra recognized word", () => {
  const result = alignSegmentWindow(
    ["بسم", "الله", "الرحمن"],
    ["بسم", "الله", "الله", "الرحمن"],
    0,
    2
  );
  assert.equal(result.matched, 3);
  assert.equal(result.unexpected, 1);
});

test("does not search before the supplied cursor", () => {
  const result = alignSegmentWindow(
    ["بسم", "الله", "الرحمن", "الرحيم"],
    ["الرحمن", "الرحيم"],
    2,
    1
  );
  assert.equal(result.startIndex, 2);
  assert.equal(result.endIndex, 4);
  assert.equal(result.matched, 2);
});

test("handles empty recognized segments", () => {
  const result = alignSegmentWindow(["الله"], [], 0);
  assert.equal(result.matched, 0);
  assert.equal(result.missing, 0);
  assert.equal(result.endIndex, 0);
});
