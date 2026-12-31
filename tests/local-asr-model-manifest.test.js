import test from "node:test";
import assert from "node:assert/strict";
import { LOCAL_QURAN_ASR_MODEL, validateLocalModelFileList } from "../src/core/local-asr-model-manifest.js";

test("pins the intended Quran ONNX model and quantized graph variants", () => {
  assert.equal(LOCAL_QURAN_ASR_MODEL.id, "onnx-community/whisper-base-ar-quran-ONNX");
  assert.equal(LOCAL_QURAN_ASR_MODEL.dtype.encoder_model, "q8");
  assert.equal(LOCAL_QURAN_ASR_MODEL.dtype.decoder_model_merged, "q8");
  assert.ok(LOCAL_QURAN_ASR_MODEL.approximateWeightBytes > 90_000_000);
});

test("reports missing files instead of accepting an incomplete model folder", () => {
  const result = validateLocalModelFileList(["config.json", "onnx/encoder_model_quantized.onnx"]);
  assert.equal(result.valid, false);
  assert.ok(result.missing.includes("onnx/decoder_model_merged_quantized.onnx"));
});

test("accepts a complete required file listing", () => {
  const result = validateLocalModelFileList([...LOCAL_QURAN_ASR_MODEL.requiredFiles]);
  assert.equal(result.valid, true);
  assert.deepEqual(result.missing, []);
});
