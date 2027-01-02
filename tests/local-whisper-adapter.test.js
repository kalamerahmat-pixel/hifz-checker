import test from "node:test";
import assert from "node:assert/strict";
import { createLocalWhisperAdapter, inspectLocalAsrRuntime, LOCAL_ASR_MODEL_PATH } from "../src/adapters/local-whisper-adapter.js";

test("reports browser runtime capabilities without claiming a model is loaded", () => {
  const result = inspectLocalAsrRuntime({ WebAssembly: {}, navigator: { gpu: {}, mediaDevices: { getUserMedia() {} } } });
  assert.deepEqual(result, { hasWebAssembly: true, hasWebGPU: true, hasMediaDevices: true, canAttemptLocalRuntime: true });
});

test("requires a local pipeline factory and safe local model folder", () => {
  assert.equal(createLocalWhisperAdapter().status, "idle");
  assert.throws(() => createLocalWhisperAdapter({ pipelineFactory() {}, modelPath: "https://example.com/model" }), /safe local model folder/);
  assert.equal(LOCAL_ASR_MODEL_PATH, "whisper-base-ar-quran-onnx");
});

test("loads through injected local runtime and transcribes Float32 audio", async () => {
  let called = false;
  const adapter = createLocalWhisperAdapter({
    pipelineFactory: async (task, path, options) => {
      called = task === "automatic-speech-recognition" && path === LOCAL_ASR_MODEL_PATH && options.local_files_only === true;
      return Object.assign(async () => ({ text: "بسم الله" }), { processor: { feature_extractor: {}, tokenizer: {} } });
    }
  });
  assert.equal(adapter.status, "idle");
  await adapter.load();
  assert.equal(adapter.status, "ready");
  assert.equal(called, true);
  const result = await adapter.transcribe(new Float32Array(1600));
  assert.equal(result.text, "بسم الله");
  assert.deepEqual(result.tokens, ["بسم", "الله"]);
  adapter.dispose();
  assert.equal(adapter.status, "idle");
});

test("rejects transcription before model load and invalid audio", async () => {
  const adapter = createLocalWhisperAdapter({ pipelineFactory: async () => Object.assign(async () => ({ text: "الله" }), { processor: { feature_extractor: {}, tokenizer: {} } }) });
  await assert.rejects(() => adapter.transcribe(new Float32Array(10)), /Load the local model/);
  await adapter.load();
  await assert.rejects(() => adapter.transcribe([]), /Float32Array/);
});

test("surfaces model loading failures and permits retry", async () => {
  let attempts = 0;
  const adapter = createLocalWhisperAdapter({ pipelineFactory: async () => {
    attempts++;
    if (attempts === 1) throw new Error("missing local model files");
    return Object.assign(async () => ({ text: "الله" }), { processor: { feature_extractor: {}, tokenizer: {} } });
  }});
  await assert.rejects(() => adapter.load(), /missing local model files/);
  assert.equal(adapter.status, "idle");
  await adapter.load();
  assert.equal(adapter.status, "ready");
});


test("browser adapter imports the generated same-origin Transformers bundle", async () => {
  const source = await (await import("node:fs/promises")).readFile(
    new URL("../src/adapters/local-whisper-adapter.js", import.meta.url),
    "utf8"
  );
  assert.ok(source.includes('import("../../vendor/transformers/transformers-runtime.js?v=20270102-11")'));
  assert.ok(source.includes('import("./transformers-runtime.js")'));
});
