import test from "node:test";
import assert from "node:assert/strict";
import { resampleToMono16k, mergeFloat32Chunks } from "../src/core/audio-resampler.js";

test("copies 16 kHz audio without changing samples", () => {
  const input = new Float32Array([0, 0.5, -0.5, 1]);
  assert.deepEqual(resampleToMono16k(input, 16000), input);
});

test("resamples 32 kHz audio to half the sample count", () => {
  const input = Float32Array.from({ length: 320 }, (_, i) => Math.sin(i / 10));
  const output = resampleToMono16k(input, 32000);
  assert.equal(output.length, 160);
  assert.ok(output.every(Number.isFinite));
});

test("rejects unsupported sample rates and invalid audio", () => {
  assert.throws(() => resampleToMono16k([], 48000), /Float32Array/);
  assert.throws(() => resampleToMono16k(new Float32Array(10), 8000), /sample rate/);
});

test("merges chunks in order", () => {
  assert.deepEqual(mergeFloat32Chunks([new Float32Array([1, 2]), new Float32Array([3])]), new Float32Array([1, 2, 3]));
});

test("rejects empty or oversized chunk arrays", () => {
  assert.throws(() => mergeFloat32Chunks([]), /No audio/);
  assert.throws(() => mergeFloat32Chunks([new Float32Array(5)], 4), /sample limit/);
});
