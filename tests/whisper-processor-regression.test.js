import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createTransformersPipelineFactory, toLocalModelPath } from "../src/adapters/transformers-runtime.js";
import { createLocalWhisperAdapter } from "../src/adapters/local-whisper-adapter.js";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("root cause regression: absolute http(s) localModelPath is converted to a root-relative path", () => {
  // Transformers.js 4.4.0 skips its local preprocessor metadata probe when
  // env.localModelPath is an absolute URL, which leaves the Whisper pipeline
  // with processor === null and throws reading 'feature_extractor'.
  assert.equal(toLocalModelPath("https://example.github.io/hifz-checker/models/"), "/hifz-checker/models/");
  assert.equal(toLocalModelPath("http://localhost:8080/models/"), "/models/");
  assert.equal(toLocalModelPath("/models/"), "/models/");
  assert.equal(toLocalModelPath("./models/"), "./models/");
  assert.equal(toLocalModelPath("models"), "models");
  assert.equal(toLocalModelPath(""), "");
});

test("factory passes the normalized local path to the runtime env", async () => {
  const env = { backends: { onnx: { wasm: {} } } };
  const factory = await createTransformersPipelineFactory({
    importer: async () => ({ env, pipeline: async () => Object.assign(async () => ({ text: "" }), { processor: { feature_extractor: {}, tokenizer: {} } }) }),
    modelRoot: "https://example.github.io/hifz-checker/models/",
    wasmRoot: "/hifz-checker/vendor/onnxruntime/"
  });
  assert.equal(env.localModelPath, "/hifz-checker/models/");
  assert.equal(env.allowRemoteModels, false);
  assert.equal(env.allowLocalModels, true);
  await factory("automatic-speech-recognition", "whisper-base-ar-quran-onnx", { local_files_only: true });
});

test("adapter rejects a pipeline with a null processor instead of enabling recording", async () => {
  const adapter = createLocalWhisperAdapter({
    pipelineFactory: async () => Object.assign(async () => ({ text: "" }), { processor: null })
  });
  await assert.rejects(() => adapter.load(), /processor is incomplete/i);
  assert.equal(adapter.status, "idle");
});

test("adapter rejects a pipeline whose processor lacks a feature extractor", async () => {
  const adapter = createLocalWhisperAdapter({
    pipelineFactory: async () => Object.assign(async () => ({ text: "" }), { processor: { feature_extractor: null, tokenizer: {} } })
  });
  await assert.rejects(() => adapter.load(), /processor is incomplete/i);
});

test("adapter accepts a pipeline with a complete processor", async () => {
  const adapter = createLocalWhisperAdapter({
    pipelineFactory: async () => Object.assign(async () => ({ text: "بسم الله" }), { processor: { feature_extractor: {}, tokenizer: {} } })
  });
  assert.equal(await adapter.load(), "ready");
});

test("the runtime factory keeps remote models disabled and local only", async () => {
  const source = await read("src/adapters/transformers-runtime.js");
  assert.ok(source.includes("runtime.env.allowRemoteModels = false"));
  assert.ok(source.includes("runtime.env.allowLocalModels = true"));
  assert.ok(source.includes("toLocalModelPath(modelRoot)"));
});
