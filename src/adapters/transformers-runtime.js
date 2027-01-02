// Lazy-load Transformers.js and force all model + WASM assets to same-origin paths.
// Missing local assets must fail closed: no CDN fallback is permitted.
// Transformers.js 4.4.0 only probes the local preprocessor/processor files when
// env.localModelPath is NOT an absolute http(s) URL (its metadata check skips
// URL paths and falls through to the disabled remote branch). An absolute
// same-origin URL therefore makes hasProcessor=false and the Whisper pipeline
// ends up with a null processor -> "Cannot read properties of null (reading
// 'feature_extractor')". Convert the same-origin model root to a root-relative
// path so the local metadata probe runs.
export function toLocalModelPath(modelRoot) {
  if (typeof modelRoot !== "string" || !modelRoot) return modelRoot;
  try {
    const parsed = new URL(modelRoot, "http://local.invalid/");
    if (parsed.origin === "http://local.invalid") return modelRoot;
    return parsed.pathname.endsWith("/") ? parsed.pathname : parsed.pathname + "/";
  } catch {
    return modelRoot;
  }
}

export async function createTransformersPipelineFactory({
  importer = () => import("@huggingface/transformers"),
  modelRoot = new URL("../../models/", import.meta.url).href,
  wasmRoot = new URL("../../vendor/onnxruntime/", import.meta.url).href
} = {}) {
  const imported = await importer();
  // Browser bundles can expose the package namespace under default when the
  // upstream browser entry is wrapped by its bundler. Accept either shape.
  const runtime = imported?.pipeline && imported?.env
    ? imported
    : imported?.default;
  if (typeof runtime?.pipeline !== "function" || !runtime.env) {
    const available = imported && typeof imported === "object" ? Object.keys(imported).join(", ") : typeof imported;
    throw new Error(`Invalid Transformers.js runtime: pipeline/env exports are required (received: ${available || "no exports"})`);
  }
  if (!runtime.env.backends?.onnx?.wasm) {
    throw new Error("Transformers.js ONNX WASM backend configuration is unavailable");
  }

  runtime.env.allowRemoteModels = false;
  runtime.env.allowLocalModels = true;
  runtime.env.localModelPath = toLocalModelPath(modelRoot);
  runtime.env.backends.onnx.wasm.wasmPaths = wasmRoot;

  return async (task, modelPath, options = {}) => {
    if (options.local_files_only !== true) {
      throw new Error("Local-only model loading is mandatory");
    }
    return runtime.pipeline(task, modelPath, {
      ...options,
      local_files_only: true
    });
  };
}
