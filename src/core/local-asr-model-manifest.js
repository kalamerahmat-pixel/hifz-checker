// Files required by the Transformers.js export of
// onnx-community/whisper-base-ar-quran-ONNX.
// Sizes are upstream model-card estimates, not cryptographic integrity checks.
export const LOCAL_QURAN_ASR_MODEL = Object.freeze({
  id: "onnx-community/whisper-base-ar-quran-ONNX",
  folder: "whisper-base-ar-quran-onnx",
  wasmFolder: "vendor/onnxruntime",
  approximateTotalDownloadMb: 110,
  license: "apache-2.0",
  dtype: Object.freeze({
    encoder_model: "q8",
    decoder_model_merged: "q8"
  }),
  requiredFiles: Object.freeze([
    "config.json",
    "generation_config.json",
    "preprocessor_config.json",
    "tokenizer.json",
    "tokenizer_config.json",
    "special_tokens_map.json",
    "added_tokens.json",
    "vocab.json",
    "merges.txt",
    "normalizer.json",
    "quantize_config.json",
    "onnx/encoder_model_quantized.onnx",
    "onnx/decoder_model_merged_quantized.onnx"
  ]),
  approximateWeightBytes: 97_800_000,
  source: "https://huggingface.co/onnx-community/whisper-base-ar-quran-ONNX"
});

export function validateLocalModelFileList(paths) {
  if (!Array.isArray(paths)) throw new TypeError("Model file paths must be an array");
  const present = new Set(paths);
  const missing = LOCAL_QURAN_ASR_MODEL.requiredFiles.filter(path => !present.has(path));
  return {
    valid: missing.length === 0,
    missing,
    requiredCount: LOCAL_QURAN_ASR_MODEL.requiredFiles.length,
    presentRequiredCount: LOCAL_QURAN_ASR_MODEL.requiredFiles.length - missing.length
  };
}
