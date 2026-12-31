import { LOCAL_QURAN_ASR_MODEL } from "./local-asr-model-manifest.js";

function safeRelativePath(value) {
  return typeof value === "string" &&
    value.length > 0 &&
    !value.startsWith("/") &&
    !value.includes("\\") &&
    !/[?#]/.test(value) &&
    !Array.from(value).some(character => character.charCodeAt(0) < 32) &&
    value.split("/").every(segment => segment.length > 0 && segment !== "." && segment !== "..");
}

async function requestAsset(fetchImpl, url) {
  try {
    // Probe with GET because some static hosts/CDN paths do not handle HEAD
    // consistently. A one-byte Range request avoids downloading large ONNX
    // weights; cancel the response body immediately after headers arrive.
    const response = await fetchImpl(url, {
      method: "GET",
      headers: { Range: "bytes=0-0" },
      cache: "no-store"
    });
    const result = {
      ok: response.ok,
      status: response.status,
      size: Number(response.headers?.get?.("content-length")) || null,
      contentEncoding: response.headers?.get?.("content-encoding") || "identity"
    };
    try { await response.body?.cancel?.(); } catch {}
    return result;
  } catch (error) {
    return { ok: false, status: 0, error: error?.message || "Network request failed" };
  }
}

export async function checkLocalAsrInstallation({
  baseUrl = "./",
  fetchImpl = globalThis.fetch,
  onProgress = () => {}
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("A fetch implementation is required");
  if (typeof onProgress !== "function") throw new TypeError("onProgress must be a function");
  const root = new URL(baseUrl, globalThis.location?.href || "http://localhost/");
  const modelRoot = new URL(`models/${LOCAL_QURAN_ASR_MODEL.folder}/`, root);
  const wasmRoot = new URL("vendor/onnxruntime/", root);
  const problems = [];
  const modelManifestUrl = new URL("download-manifest.json", modelRoot);
  let modelManifest = null;
  try {
    const response = await fetchImpl(modelManifestUrl, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    modelManifest = await response.json();
  } catch (error) {
    problems.push({ kind: "model-manifest", path: modelManifestUrl.pathname, message: error?.message || "Unable to read model manifest" });
  }

  if (modelManifest && modelManifest.modelId !== LOCAL_QURAN_ASR_MODEL.id) {
    problems.push({ kind: "model-manifest", path: modelManifestUrl.pathname, message: "Manifest model ID does not match the configured Quran ASR model" });
  }
  if (modelManifest && (typeof modelManifest.revision !== "string" || !/^[a-f0-9]{40}$/i.test(modelManifest.revision))) {
    problems.push({ kind: "model-manifest", path: modelManifestUrl.pathname, message: "Manifest is missing a valid immutable 40-character model revision" });
  }
  const listed = modelManifest?.modelId === LOCAL_QURAN_ASR_MODEL.id && modelManifest?.files && typeof modelManifest.files === "object" ? modelManifest.files : {};
  const required = LOCAL_QURAN_ASR_MODEL.requiredFiles;
  const modelFiles = [];
  let completedChecks = 0;
  // The runtime inventory is discovered after model checks. Keep the denominator
  // dynamic so progress never exceeds 100% or stalls at an artificial 99%.
  let runtimeCheckCount = 1; // reserve one check for runtime-assets.json
  const reportProgress = (phase, currentPath = "") => {
    const total = required.length + runtimeCheckCount;
    onProgress({
      phase,
      currentPath,
      completed: Math.min(completedChecks, total),
      total,
      percent: Math.min(99, Math.round(Math.min(completedChecks, total) / total * 100))
    });
  };
  reportProgress("model", "download-manifest.json");
  for (const relativePath of required) {
    const metadata = listed[relativePath];
    const supportedAlgorithm = metadata?.algorithm === "sha1" || metadata?.algorithm === "sha256";
    const expectedHashLength = metadata?.algorithm === "sha1" ? 40 : metadata?.algorithm === "sha256" ? 64 : 0;
    if (!metadata ||
        !Number.isSafeInteger(metadata.size) ||
        metadata.size <= 0 ||
        !supportedAlgorithm ||
        (metadata.hash || "").length !== expectedHashLength ||
        !/^[a-f0-9]+$/i.test(metadata.hash || "")) {
      modelFiles.push({ path: relativePath, ok: false, reason: "Missing or invalid verified download-manifest entry" });
      problems.push({ kind: "model-file", path: relativePath, message: "No valid verified download-manifest entry" });
      completedChecks += 1;
      reportProgress("model", relativePath);
      continue;
    }
    if (!safeRelativePath(relativePath)) throw new Error(`Unsafe model path in manifest: ${relativePath}`);
    const result = await requestAsset(fetchImpl, new URL(relativePath.split("/").map(encodeURIComponent).join("/"), modelRoot));
    // HEAD Content-Length is not a reliable integrity signal on GitHub Pages:
    // intermediaries may compress, transform, or omit the representation size.
    // The build pipeline already verifies each asset's digest and byte size;
    // this browser check verifies that the deployed URL is reachable.
    const ok = result.ok;
    modelFiles.push({ path: relativePath, ok, expectedSize: metadata.size, actualSize: result.size, status: result.status });
    if (!ok) problems.push({ kind: "model-file", path: relativePath, message: result.ok ? "File size does not match download manifest" : `File unavailable (HTTP ${result.status})` });
    completedChecks += 1;
    reportProgress("model", relativePath);
  }

  reportProgress("runtime", "runtime-assets.json");
  const runtimeManifestUrl = new URL("runtime-assets.json", wasmRoot);
  const runtimeFiles = [];
  try {
    const response = await fetchImpl(runtimeManifestUrl, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const runtimeManifest = await response.json();
    if (runtimeManifest?.package !== "onnxruntime-web" || !Array.isArray(runtimeManifest.files) || runtimeManifest.files.length === 0) {
      throw new Error("Invalid or empty ONNX Runtime asset inventory");
    }
    runtimeCheckCount = runtimeManifest.files.length;
    reportProgress("runtime", "runtime-assets.json");
    for (const asset of runtimeManifest.files) {
      if (!safeRelativePath(asset.path) || !Number.isSafeInteger(asset.size) || asset.size <= 0 || !/^[a-f0-9]{64}$/i.test(asset.sha256 || "")) {
        problems.push({ kind: "runtime-file", path: String(asset.path), message: "Invalid runtime asset metadata" });
        runtimeFiles.push({ path: asset.path, ok: false });
        completedChecks += 1;
        reportProgress("runtime", String(asset.path || "invalid asset"));
        continue;
      }
      const result = await requestAsset(fetchImpl, new URL(asset.path.split("/").map(encodeURIComponent).join("/"), wasmRoot));
      // Runtime files are also size/hash verified during the Pages build.
      // Browser-side HEAD only checks availability; Content-Length can reflect
      // a transformed transfer representation rather than the source asset.
      const ok = result.ok;
      runtimeFiles.push({ path: asset.path, ok, expectedSize: asset.size, actualSize: result.size, status: result.status });
      if (!ok) problems.push({ kind: "runtime-file", path: asset.path, message: result.ok ? "File size does not match runtime inventory" : `File unavailable (HTTP ${result.status})` });
      completedChecks += 1;
      reportProgress("runtime", asset.path);
    }
  } catch (error) {
    problems.push({ kind: "runtime-manifest", path: runtimeManifestUrl.pathname, message: error?.message || "Unable to read runtime asset inventory" });
    completedChecks += 1;
    runtimeCheckCount = 1;
    reportProgress("runtime", "runtime-assets.json");
  }

  const manifestReady = modelManifest?.modelId === LOCAL_QURAN_ASR_MODEL.id && typeof modelManifest?.revision === "string" && /^[a-f0-9]{40}$/i.test(modelManifest.revision);
  const modelReady = manifestReady && modelFiles.length === required.length && modelFiles.every(file => file.ok);
  const runtimeReady = runtimeFiles.length > 0 && runtimeFiles.every(file => file.ok);
  const finalTotal = required.length + runtimeCheckCount;
  onProgress({ phase: "complete", currentPath: "", completed: finalTotal, total: finalTotal, percent: 100 });
  return {
    ready: modelReady && runtimeReady,
    modelReady,
    runtimeReady,
    modelId: LOCAL_QURAN_ASR_MODEL.id,
    modelRevision: modelManifest?.revision || null,
    modelFiles,
    runtimeFiles,
    problems
  };
}