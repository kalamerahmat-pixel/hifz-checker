import test from "node:test";
import assert from "node:assert/strict";
import { createTransformersPipelineFactory } from "../src/adapters/transformers-runtime.js";

test("configures Transformers.js to use local models and block remote models", async () => {
  const env = { allowRemoteModels: true, allowLocalModels: false };
  let pipelineArgs;
  const factory = await createTransformersPipelineFactory({
    importer: async () => ({
      env,
      pipeline: async (...args) => {
        pipelineArgs = args;
        return async () => ({ text: "الحمد لله" });
      }
    }),
    modelRoot: "/app/models/"
  });
  assert.equal(env.allowRemoteModels, false);
  assert.equal(env.allowLocalModels, true);
  assert.equal(env.localModelPath, "/app/models/");
  await factory("automatic-speech-recognition", "whisper-base-ar-quran-onnx", { local_files_only: true });
  assert.equal(pipelineArgs[2].local_files_only, true);
});

test("fails closed if caller does not request local-only loading", async () => {
  const factory = await createTransformersPipelineFactory({
    importer: async () => ({ env: {}, pipeline: async () => () => ({ text: "" }) })
  });
  await assert.rejects(
    () => factory("automatic-speech-recognition", "./models/missing", {}),
    /Local-only/
  );
});

test("rejects incomplete runtime exports", async () => {
  await assert.rejects(
    () => createTransformersPipelineFactory({ importer: async () => ({ pipeline() {} }) }),
    /pipeline\/env/
  );
});
