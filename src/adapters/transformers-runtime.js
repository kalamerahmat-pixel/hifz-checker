// Lazy-load Transformers.js and force all model + WASM assets to same-origin paths.
// Missing local assets must fail closed: no CDN fallback is permitted.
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
  runtime.env.localModelPath = modelRoot;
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
