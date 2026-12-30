// Lazy-load the locally installed Transformers.js package.
// Remote model resolution is disabled: missing local files must fail closed.
export async function createTransformersPipelineFactory({
  importer = () => import("@huggingface/transformers"),
  modelRoot = new URL("../../models/", import.meta.url).href
} = {}) {
  const runtime = await importer();
  if (typeof runtime.pipeline !== "function" || !runtime.env) {
    throw new Error("Invalid Transformers.js runtime: pipeline/env exports are required");
  }

  runtime.env.allowRemoteModels = false;
  runtime.env.allowLocalModels = true;
  runtime.env.localModelPath = modelRoot;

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
