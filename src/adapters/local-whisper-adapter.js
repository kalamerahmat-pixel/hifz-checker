import { validateOfflineAsrResult } from "../core/offline-asr-contract.js";
import { LOCAL_QURAN_ASR_MODEL } from "../core/local-asr-model-manifest.js";

export const LOCAL_ASR_MODEL_PATH = LOCAL_QURAN_ASR_MODEL.folder;
export const LOCAL_ASR_MODEL_ID = LOCAL_QURAN_ASR_MODEL.id;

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

export function createLocalWhisperAdapter({
  pipelineFactory = null,
  modelPath = LOCAL_ASR_MODEL_PATH,
  device = "wasm"
} = {}) {
  let pipeline = null;
  let loading = false;
  let loadingPromise = null;
  if (pipelineFactory !== null && typeof pipelineFactory !== "function") {
    throw new TypeError("pipelineFactory must be a function when supplied");
  }
  if (typeof modelPath !== "string" || !/^([a-z0-9-]+)$/i.test(modelPath)) {
    throw new TypeError("Offline model path must be a safe local model folder name");
  }
  if (!["wasm", "webgpu"].includes(device)) throw new TypeError("Unsupported local inference device");

  return {
    get status() {
      return loading ? "loading" : pipeline ? "ready" : "idle";
    },
    async load() {
      if (pipeline) return this.status;
      if (loading && loadingPromise) return loadingPromise;
      loading = true;
      loadingPromise = (async () => {
        try {
        let factory = pipelineFactory;
        if (!factory) {
          const { createTransformersPipelineFactory } = await import("./transformers-runtime.js");
          const runtime = await import("../../vendor/transformers/transformers-runtime.js?v=20270102-11");
          factory = await createTransformersPipelineFactory({ importer: async () => runtime });
        }
          pipeline = await factory("automatic-speech-recognition", modelPath, {
            device,
            local_files_only: true,
            dtype: LOCAL_QURAN_ASR_MODEL.dtype
          });
          if (typeof pipeline !== "function") throw new Error("ASR pipeline factory returned an invalid pipeline");
        // Real Transformers.js pipelines are callables that own a `processor`
        // property (possibly null). Reject a missing/incomplete processor now so
        // recording is never enabled when transcription would fail later.
        if (Object.hasOwn(pipeline, "processor") && (!pipeline.processor || !pipeline.processor.feature_extractor || !pipeline.processor.tokenizer)) {
          throw new Error("Local ASR processor is incomplete (missing feature extractor or tokenizer). Check that preprocessor_config.json and tokenizer files are served from the same origin.");
        }
          return "ready";
        } catch (error) {
          pipeline = null;
          throw error;
        } finally {
          loading = false;
          loadingPromise = null;
        }
      })();
      return loadingPromise;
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
      if (typeof pipeline?.dispose === "function") pipeline.dispose();
      pipeline = null;
      return "idle";
    }
  };
}
