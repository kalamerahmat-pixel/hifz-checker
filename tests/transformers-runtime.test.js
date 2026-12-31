import test from "node:test";
import assert from "node:assert/strict";
import { createTransformersPipelineFactory } from "../src/adapters/transformers-runtime.js";

test("configures model and ONNX WASM assets to local-only paths", async () => {
  const env = {
    allowRemoteModels: true,
    allowLocalModels: false,
    backends: { onnx: { wasm: { wasmPaths: "https://cdn.example/" } } }
  };
  let pipelineArgs;
  await createTransformersPipelineFactory({
    importer: async () => ({
      env,
      pipeline: async (...args) => {
        pipelineArgs = args;
        return async () => ({ text: "الحمد لله" });
      }
    }),
    modelRoot: "/app/models/",
    wasmRoot: "/app/vendor/onnxruntime/"
  }).then(async factory => {
    assert.equal(env.allowRemoteModels, false);
    assert.equal(env.allowLocalModels, true);
    assert.equal(env.localModelPath, "/app/models/");
    assert.equal(env.backends.onnx.wasm.wasmPaths, "/app/vendor/onnxruntime/");
    await factory("automatic-speech-recognition", "whisper-base-ar-quran-onnx", { local_files_only: true });
  });
  assert.equal(pipelineArgs[2].local_files_only, true);
});

test("fails closed if caller does not request local-only loading", async () => {
  const factory = await createTransformersPipelineFactory({
    importer: async () => ({ env: { backends: { onnx: { wasm: {} } } }, pipeline: async () => () => ({ text: "" }) })
  });
  await assert.rejects(
    () => factory("automatic-speech-recognition", "missing-model", {}),
    /Local-only/
  );
});

test("rejects incomplete runtime exports", async () => {
  await assert.rejects(
    () => createTransformersPipelineFactory({ importer: async () => ({ pipeline() {} }) }),
    /pipeline\/env/
  );
});

test("rejects runtime without configurable ONNX WASM backend", async () => {
  await assert.rejects(
    () => createTransformersPipelineFactory({ importer: async () => ({ pipeline() {}, env: {} }) }),
    /WASM backend/
  );
});


test("uses the same-origin bundled browser runtime by default", async () => {
  const source = await (await import("node:fs/promises")).readFile(
    new URL("../src/adapters/transformers-runtime.js", import.meta.url),
    "utf8"
  );
  assert.ok(source.includes('import("@huggingface/transformers")'));
});


test("loads the bundled Transformers.js package exports, not the wrapper module", async () => {
  const source = await (await import("node:fs/promises")).readFile(
    new URL("../src/adapters/local-whisper-adapter.js", import.meta.url),
    "utf8"
  );
  assert.ok(source.includes('import("../../vendor/transformers/transformers-runtime.js?v=20261231-10")'));
  assert.match(source, /importer:\s*async\s*\(\)\s*=>\s*runtime/);
});

test("accepts a default-exported browser runtime namespace", async () => {
  const env = { backends: { onnx: { wasm: {} } } };
  const factory = await createTransformersPipelineFactory({
    importer: async () => ({
      default: {
        env,
        pipeline: async () => async () => ({ text: "الحمد لله" })
      }
    })
  });
  assert.equal(env.allowRemoteModels, false);
  assert.equal(typeof factory, "function");
});
