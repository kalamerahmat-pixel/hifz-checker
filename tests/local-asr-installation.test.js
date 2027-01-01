import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkLocalAsrInstallation } from "../src/core/local-asr-installation.js";
import { LOCAL_QURAN_ASR_MODEL } from "../src/core/local-asr-model-manifest.js";

function fakeFetch({ missing = new Set(), badSize = new Set(), noRuntime = false } = {}) {
  const modelFiles = Object.fromEntries(LOCAL_QURAN_ASR_MODEL.requiredFiles.map(path => [path, { size: 100, hash: "a".repeat(64), algorithm: "sha256" }]));
  const runtimeFiles = [{ path: "ort-wasm-simd-threaded.wasm", size: 200, sha256: "b".repeat(64) }];
  return async (input, options = {}) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/download-manifest.json")) return { ok: true, json: async () => ({ modelId: LOCAL_QURAN_ASR_MODEL.id, revision: "a".repeat(40), files: modelFiles }) };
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
  assert.equal(result.modelRevision, "a".repeat(40));
  assert.equal(result.problems.length, 0);
});

test("reports missing model files", async () => {
  const result = await checkLocalAsrInstallation({ fetchImpl: fakeFetch({ missing: new Set(["config.json"]) }) });
  assert.equal(result.modelReady, false);
  assert.ok(result.problems.some(problem => problem.path === "config.json"));
});

test("ignores unreliable HEAD content lengths but rejects missing runtime inventory", async () => {
  const result = await checkLocalAsrInstallation({ fetchImpl: fakeFetch({ badSize: new Set(["tokenizer.json"]), noRuntime: true }) });
  assert.equal(result.modelReady, true);
  assert.equal(result.ready, false);
  assert.ok(!result.problems.some(problem => problem.path === "tokenizer.json"));
  assert.ok(result.problems.some(problem => problem.kind === "runtime-manifest"));
});

test("reports progress and finishes at 100 percent", async () => {
  const updates = [];
  await checkLocalAsrInstallation({ fetchImpl: fakeFetch(), onProgress: step => updates.push(step) });
  assert.ok(updates.length > 1);
  assert.equal(updates.at(-1).phase, "complete");
  assert.equal(updates.at(-1).percent, 100);
  assert.ok(updates.some(step => step.phase === "model"));
  assert.ok(updates.some(step => step.phase === "runtime"));
});


test("checks nested runtime asset paths without encoding path separators", async () => {
  const seen = [];
  const baseFetch = fakeFetch();
  const fetchImpl = async (input, options = {}) => {
    const url = new URL(input);
    seen.push(url.pathname);
    if (url.pathname.endsWith("/runtime-assets.json")) {
      return { ok: true, json: async () => ({
        package: "onnxruntime-web",
        files: [{ path: "nested/ort-wasm.wasm", size: 200, sha256: "c".repeat(64) }]
      }) };
    }
    if (url.pathname.endsWith("/nested/ort-wasm.wasm")) {
      return { ok: true, headers: { get: () => "200" } };
    }
    return baseFetch(input, options);
  };
  const result = await checkLocalAsrInstallation({ fetchImpl });
  assert.equal(result.runtimeReady, true);
  assert.ok(seen.some(path => path.endsWith("/vendor/onnxruntime/nested/ort-wasm.wasm")));
});

test("rejects unsafe runtime asset paths before requesting them", async () => {
  const baseFetch = fakeFetch();
  let unsafeRequested = false;
  const fetchImpl = async (input, options = {}) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/runtime-assets.json")) {
      return { ok: true, json: async () => ({
        package: "onnxruntime-web",
        files: [{ path: "../outside.wasm", size: 200, sha256: "d".repeat(64) }]
      }) };
    }
    if (url.pathname.includes("outside.wasm")) unsafeRequested = true;
    return baseFetch(input, options);
  };
  const result = await checkLocalAsrInstallation({ fetchImpl });
  assert.equal(result.runtimeReady, false);
  assert.equal(unsafeRequested, false);
  assert.ok(result.problems.some(problem => problem.kind === "runtime-file"));
});


test("rejects unsupported model hash algorithms and mismatched digest lengths", async () => {
  for (const metadata of [
    { size: 100, hash: "a".repeat(64), algorithm: "md5" },
    { size: 100, hash: "a".repeat(40), algorithm: "sha256" },
    { size: 100, hash: "a".repeat(64), algorithm: "sha1" }
  ]) {
    const baseFetch = fakeFetch();
    const fetchImpl = async (input, options = {}) => {
      const url = new URL(input);
      if (url.pathname.endsWith("/download-manifest.json")) {
        const files = Object.fromEntries(LOCAL_QURAN_ASR_MODEL.requiredFiles.map(path => [path, { size: 100, hash: "a".repeat(64), algorithm: "sha256" }]));
        files["config.json"] = metadata;
        return { ok: true, json: async () => ({ modelId: LOCAL_QURAN_ASR_MODEL.id, revision: "a".repeat(40), files }) };
      }
      return baseFetch(input, options);
    };
    const result = await checkLocalAsrInstallation({ fetchImpl });
    assert.equal(result.modelReady, false);
    assert.ok(result.problems.some(problem => problem.path === "config.json"));
  }
});

test("rejects non-immutable model revision strings", async () => {
  const baseFetch = fakeFetch();
  const fetchImpl = async (input, options = {}) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/download-manifest.json")) {
      const files = Object.fromEntries(LOCAL_QURAN_ASR_MODEL.requiredFiles.map(path => [path, { size: 100, hash: "a".repeat(64), algorithm: "sha256" }]));
      return { ok: true, json: async () => ({ modelId: LOCAL_QURAN_ASR_MODEL.id, revision: "main", files }) };
    }
    return baseFetch(input, options);
  };
  const result = await checkLocalAsrInstallation({ fetchImpl });
  assert.equal(result.modelReady, false);
  assert.ok(result.problems.some(problem => problem.kind === "model-manifest"));
});


test("accepts compressed Pages responses whose transfer size differs from manifest size", async () => {
  const baseFetch = fakeFetch();
  const fetchImpl = async (input, options = {}) => {
    const response = await baseFetch(input, options);
    const url = new URL(input);
    if (url.pathname.endsWith("/download-manifest.json") || url.pathname.endsWith("/runtime-assets.json")) return response;
    return {
      ...response,
      headers: { get: name => name === "content-length" ? "42" : name === "content-encoding" ? "br" : null }
    };
  };
  const result = await checkLocalAsrInstallation({ fetchImpl });
  assert.equal(result.ready, true);
  assert.equal(result.problems.length, 0);
});


test("accepts identity-encoded assets when HEAD Content-Length differs", async () => {
  const baseFetch = fakeFetch({ badSize: new Set(["config.json", "ort-wasm-simd-threaded.wasm"]) });
  const result = await checkLocalAsrInstallation({ fetchImpl: baseFetch });
  assert.equal(result.ready, true);
  assert.equal(result.problems.length, 0);
});


test("probes model and runtime assets with GET Range rather than HEAD", async () => {
  const calls = [];
  const baseFetch = fakeFetch();
  const fetchImpl = async (input, options = {}) => {
    calls.push({ method: options.method, range: options.headers?.Range });
    return baseFetch(input, options);
  };
  const result = await checkLocalAsrInstallation({ fetchImpl });
  assert.equal(result.ready, true);
  assert.ok(calls.length >= LOCAL_QURAN_ASR_MODEL.requiredFiles.length + 1);
  const assetCalls = calls.filter(call => call.method === "GET");
  assert.ok(assetCalls.length >= LOCAL_QURAN_ASR_MODEL.requiredFiles.length + 1);
  assert.ok(assetCalls.every(call => call.range === "bytes=0-0"));
});


test("service worker bypasses Range requests and never caches partial responses", async () => {
  const source = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.match(source, /if\s*\(request\.headers\.has\(['"]range['"]\)\)\s*\{\s*event\.respondWith\(fetch\(request\)\);\s*return;/);
  assert.match(source, /response\.status\s*===\s*200/);
  assert.match(source, /hifz-checker-shell-v\d+/);
});
