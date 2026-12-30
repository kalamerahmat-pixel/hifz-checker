import { validateOfflineAsrResult } from "../core/offline-asr-contract.js";

export const LOCAL_ASR_MODEL_PATH = "./models/whisper-base-ar-quran-onnx/";
export const LOCAL_ASR_MODEL_ID = "onnx-community/whisper-base-ar-quran-ONNX";

export function inspectLocalAsrRuntime(env = globalThis) {
  const hasWebAssembly = typeof env.WebAssembly === "object";
  const hasWebGPU = !!env.navigator?.gpu;
  const hasMediaDevices = !!env.navigator?.mediaDevices?.getUserMedia;
  return {
    hasWebAssembly,
    hasWebGPU,
    hasMediaDevices,
    canAttemptLocalRuntime: hasWebAssembly
  };
}

// pipelineFactory must be supplied by a locally bundled Transformers.js runtime.
// The adapter deliberately does not import a CDN module or download model weights.
export function createLocalWhisperAdapter({
  pipelineFactory,
  modelPath = LOCAL_ASR_MODEL_PATH,
  device = "wasm"
} = {}) {
  let pipeline = null;
  let loading = false;
  if (typeof pipelineFactory !== "function") throw new TypeError("A locally bundled ASR pipeline factory is required");
  if (typeof modelPath !== "string" || !modelPath.startsWith("./")) {
    throw new TypeError("Offline model path must be a same-origin relative path");
  }
  if (!["wasm", "webgpu"].includes(device)) throw new TypeError("Unsupported local inference device");

  return {
    get status() {
      return loading ? "loading" : pipeline ? "ready" : "idle";
    },
    async load() {
      if (pipeline) return this.status;
      if (loading) throw new Error("Model load already in progress");
      loading = true;
      try {
        pipeline = await pipelineFactory("automatic-speech-recognition", modelPath, {
          device,
          local_files_only: true
        });
        if (typeof pipeline !== "function") throw new Error("ASR pipeline factory returned an invalid pipeline");
        return "ready";
      } catch (error) {
        pipeline = null;
        throw error;
      } finally {
        loading = false;
      }
    },
    async transcribe(audio, options = {}) {
      if (!pipeline) throw new Error("Load the local model before transcription");
      if (!(audio instanceof Float32Array) || audio.length === 0) throw new TypeError("Audio must be a non-empty Float32Array");
      const result = await pipeline(audio, { sampling_rate: 16000, ...options });
      const text = typeof result === "string" ? result : result?.text;
      if (typeof text !== "string") throw new Error("ASR runtime returned no transcript");
      const tokens = text.trim().split(/\s+/).filter(Boolean);
      return validateOfflineAsrResult({ text, tokens, isFinal: true });
    },
    dispose() {
      pipeline = null;
      return "idle";
    }
  };
}
