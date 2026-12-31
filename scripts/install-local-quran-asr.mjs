import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCAL_QURAN_ASR_MODEL } from "../src/core/local-asr-model-manifest.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function runStep(label, script) {
  return new Promise((resolve, reject) => {
    console.log("\n==> " + label);
    const child = spawn(process.execPath, [path.join(root, script)], {
      cwd: root,
      stdio: "inherit",
      env: process.env
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(label + " failed (" + (signal || "exit " + code) + ")"));
    });
  });
}

async function verifyFile(filePath, expectedSize, expectedHash, algorithm) {
  const absolute = path.resolve(root, filePath);
  if (!absolute.startsWith(root + path.sep)) throw new Error("Unsafe asset path: " + filePath);
  const bytes = await readFile(absolute);
  if (bytes.length !== expectedSize) throw new Error("Size mismatch: " + filePath);
  const digest = createHash(algorithm).update(algorithm === "sha1" && expectedHash.gitBlob ? Buffer.concat([Buffer.from("blob " + bytes.length + "\0"), bytes]) : bytes).digest("hex");
  if (digest !== expectedHash.value) throw new Error("Integrity mismatch: " + filePath);
}

async function verifyInstallation() {
  const modelRoot = path.join(root, "models", LOCAL_QURAN_ASR_MODEL.folder);
  const modelManifest = JSON.parse(await readFile(path.join(modelRoot, "download-manifest.json"), "utf8"));
  if (modelManifest.modelId !== LOCAL_QURAN_ASR_MODEL.id || typeof modelManifest.revision !== "string" || !modelManifest.revision) {
    throw new Error("Downloaded model manifest has an invalid model ID or pinned revision");
  }
  for (const relativePath of LOCAL_QURAN_ASR_MODEL.requiredFiles) {
    const entry = modelManifest.files?.[relativePath];
    if (!entry || !Number.isSafeInteger(entry.size) || !/^[a-f0-9]{40}$|^[a-f0-9]{64}$/i.test(entry.hash || "")) {
      throw new Error("Missing or invalid model verification entry: " + relativePath);
    }
    if (!["sha1", "sha256"].includes(entry.algorithm)) {
      throw new Error("Unsupported model verification algorithm: " + relativePath);
    }
    const algorithm = entry.algorithm;
    const expectedHashLength = algorithm === "sha256" ? 64 : 40;
    if (entry.hash.length !== expectedHashLength) {
      throw new Error("Model verification digest length does not match its algorithm: " + relativePath);
    }
    await verifyFile(path.join("models", LOCAL_QURAN_ASR_MODEL.folder, relativePath), entry.size, { value: entry.hash, gitBlob: entry.gitBlob === true }, algorithm);
  }

  const runtimeRoot = path.join(root, "vendor", "onnxruntime");
  const runtimeManifest = JSON.parse(await readFile(path.join(runtimeRoot, "runtime-assets.json"), "utf8"));
  if (runtimeManifest.package !== "onnxruntime-web" || !Array.isArray(runtimeManifest.files) || runtimeManifest.files.length === 0) {
    throw new Error("ONNX Runtime asset inventory is missing or invalid");
  }
  for (const asset of runtimeManifest.files) {
    if (typeof asset.path !== "string" ||
        asset.path.length === 0 ||
        path.isAbsolute(asset.path) ||
        asset.path.includes("\\") ||
        asset.path.split(/[\\/]/).some(segment => segment === "" || segment === "." || segment === "..") ||
        !Number.isSafeInteger(asset.size) ||
        asset.size <= 0 ||
        !/^[a-f0-9]{64}$/i.test(asset.sha256 || "")) {
      throw new Error("Invalid ONNX Runtime asset metadata: " + asset.path);
    }
    const absoluteAssetPath = path.resolve(runtimeRoot, asset.path);
    if (!absoluteAssetPath.startsWith(runtimeRoot + path.sep)) {
      throw new Error("Unsafe ONNX Runtime asset path: " + asset.path);
    }
    const bytes = await readFile(absoluteAssetPath);
    if (bytes.length !== asset.size) throw new Error("ONNX Runtime asset size mismatch: " + asset.path);
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== asset.sha256) throw new Error("ONNX Runtime asset SHA-256 mismatch: " + asset.path);
  }
  console.log("\nInstallation verified.");
  console.log("Model: " + modelManifest.modelId);
  console.log("Pinned revision: " + modelManifest.revision);
  console.log("Model files: " + LOCAL_QURAN_ASR_MODEL.requiredFiles.length);
  console.log("ONNX Runtime WASM files: " + runtimeManifest.files.length);
}

try {
  await runStep("Download and verify Quran ASR model", "scripts/download-quran-asr-model.mjs");
  await runStep("Prepare local ONNX Runtime WASM assets", "scripts/copy-onnx-wasm.mjs");
  await verifyInstallation();
} catch (error) {
  console.error("\nLocal Quran ASR installation failed:", error.message);
  process.exitCode = 1;
}
