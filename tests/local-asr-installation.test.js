import test from "node:test";
import assert from "node:assert/strict";
import { checkLocalAsrInstallation } from "../src/core/local-asr-installation.js";
import { LOCAL_QURAN_ASR_MODEL } from "../src/core/local-asr-model-manifest.js";

function fakeFetch({ missing = new Set(), badSize = new Set(), noRuntime = false } = {}) {
  const modelFiles = Object.fromEntries(LOCAL_QURAN_ASR_MODEL.requiredFiles.map(path => [path, { size: 100, hash: "a".repeat(64), algorithm: "sha256" }]));
  const runtimeFiles = [{ path: "ort-wasm-simd-threaded.wasm", size: 200, sha256: "b".repeat(64) }];
  return async (input, options = {}) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/download-manifest.json")) return { ok: true, json: async () => ({ revision: "abc123", files: modelFiles }) };
    if (url.pathname.endsWith("/runtime-assets.json")) return noRuntime ? { ok: false, status: 404 } : { ok: true, json: async () => ({ package: "onnxruntime-web", files: runtimeFiles }) };
    const path = decodeURIComponent(url.pathname.split("/").slice(-1)[0]);
    const fullPath = url.pathname.includes("/onnx/") ? `onnx/${path}` : path;
    const isMissing = missing.has(fullPath) || missing.has(path);
    const size = badSize.has(fullPath) || badSize.has(path) ? 99 : url.pathname.includes("/vendor/") ? 200 : 100;
    return { ok: !isMissing, status: isMissing ? 404 : 200, headers: { get: name => name === "content-length" ? String(size) : null } };
  };
}

test("accepts a complete model and runtime asset installation", async () => {
  const result = await checkLocalAsrInstallation({ fetchImpl: fakeFetch() });
  assert.equal(result.ready, true);
  assert.equal(result.modelRevision, "abc123");
  assert.equal(result.problems.length, 0);
});

test("reports missing model files", async () => {
  const result = await checkLocalAsrInstallation({ fetchImpl: fakeFetch({ missing: new Set(["config.json"]) }) });
  assert.equal(result.modelReady, false);
  assert.ok(result.problems.some(problem => problem.path === "config.json"));
});

test("rejects size mismatches and missing runtime inventory", async () => {
  const result = await checkLocalAsrInstallation({ fetchImpl: fakeFetch({ badSize: new Set(["tokenizer.json"]), noRuntime: true }) });
  assert.equal(result.ready, false);
  assert.ok(result.problems.some(problem => problem.path === "tokenizer.json"));
  assert.ok(result.problems.some(problem => problem.kind === "runtime-manifest"));
});