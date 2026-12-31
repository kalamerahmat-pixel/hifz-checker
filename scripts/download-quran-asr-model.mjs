import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { LOCAL_QURAN_ASR_MODEL } from "../src/core/local-asr-model-manifest.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const modelId = LOCAL_QURAN_ASR_MODEL.id;
const folder = LOCAL_QURAN_ASR_MODEL.folder;
const targetRoot = path.resolve(root, "models", folder);
if (!targetRoot.startsWith(path.resolve(root, "models") + path.sep)) throw new Error("Unsafe model destination");

const api = `https://huggingface.co/api/models/${modelId}`;
const metadataResponse = await fetch(api);
if (!metadataResponse.ok) throw new Error(`Hugging Face model metadata failed: HTTP ${metadataResponse.status}`);
const metadata = await metadataResponse.json();
if (typeof metadata.sha !== "string" || !/^[a-f0-9]{40}$/i.test(metadata.sha)) {
  throw new Error("Model API did not provide a valid immutable 40-character commit SHA");
}
const revision = metadata.sha;

// The Hub tree API may paginate large repositories. Follow its Link header
// rather than silently treating the first page as the complete model inventory.
const tree = [];
let treeUrl = `${api}/tree/${revision}?recursive=true&limit=1000`;
let treePages = 0;
while (treeUrl) {
  treePages += 1;
  if (treePages > 100) throw new Error("Hugging Face model tree exceeded the 100-page safety limit");
  const treeResponse = await fetch(treeUrl);
  if (!treeResponse.ok) throw new Error(`Hugging Face model file listing failed: HTTP ${treeResponse.status}`);
  const page = await treeResponse.json();
  if (!Array.isArray(page)) throw new Error("Unexpected Hugging Face model tree response");
  tree.push(...page);
  const link = treeResponse.headers.get("link") || "";
  const next = link.split(",").map(part => part.trim()).find(part => /rel="next"/.test(part));
  treeUrl = next?.match(/^<([^>]+)>/)?.[1] || null;
}

const required = [...LOCAL_QURAN_ASR_MODEL.requiredFiles];
const byPath = new Map(tree.filter(item => item.type === "file").map(item => [item.path, item]));
const missing = required.filter(file => !byPath.has(file));
if (missing.length) throw new Error(`Model revision ${revision} is missing required files: ${missing.join(", ")}`);

const expectedHashes = new Map();
for (const file of required) {
  const entry = byPath.get(file);
  const isLfs = typeof entry.lfs?.oid === "string";
  const hash = isLfs ? entry.lfs.oid.replace(/^sha256:/, "") : entry.oid;
  const validHash = isLfs ? /^[a-f0-9]{64}$/i.test(hash || "") : /^[a-f0-9]{40}$/i.test(hash || "");
  if (!validHash) throw new Error(`No supported upstream integrity digest available for ${file}; refusing download`);
  if (!Number.isSafeInteger(entry.size) || entry.size <= 0) throw new Error(`Invalid file size for ${file}`);
  expectedHashes.set(file, { hash: hash.toLowerCase(), size: entry.size, algorithm: isLfs ? "sha256" : "git-sha1" });
}

await mkdir(targetRoot, { recursive: true });
for (const file of required) {
  const { hash: expectedHash, size: expectedSize, algorithm } = expectedHashes.get(file);
  const destination = path.resolve(targetRoot, file);
  if (!destination.startsWith(targetRoot + path.sep)) throw new Error(`Unsafe model file path: ${file}`);
  await mkdir(path.dirname(destination), { recursive: true });
  const temporary = destination + ".part";
  await rm(temporary, { force: true });

  const encodedFile = file.split("/").map(encodeURIComponent).join("/");
  const url = `https://huggingface.co/${modelId}/resolve/${revision}/${encodedFile}`;
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok || !response.body) throw new Error(`Download failed for ${file}: HTTP ${response.status}`);
  const digest = createHash(algorithm === "sha256" ? "sha256" : "sha1");
  const gitBlobDigest = algorithm === "git-sha1" ? createHash("sha1") : null;
  if (gitBlobDigest) gitBlobDigest.update("blob " + expectedSize + String.fromCharCode(0));
  let bytes = 0;
  const verifier = new Transform({
    transform(chunk, encoding, callback) {
      bytes += chunk.length;
      digest.update(chunk);
      gitBlobDigest?.update(chunk);
      callback(null, chunk);
    }
  });
  try {
    await pipeline(response.body, verifier, createWriteStream(temporary));
    const actualHash = digest.digest("hex");
    const actualGitBlobHash = gitBlobDigest?.digest("hex") || null;
    if (bytes !== expectedSize) throw new Error(`Size mismatch for ${file}: expected ${expectedSize}, got ${bytes}`);
    const gitBlob = algorithm === "git-sha1" && actualGitBlobHash === expectedHash;
    const rawSha1 = algorithm === "git-sha1" && actualHash === expectedHash;
    if (algorithm === "sha256" ? actualHash !== expectedHash : !(gitBlob || rawSha1)) {
      throw new Error(`${algorithm} mismatch for ${file} (neither raw SHA-1 nor Git blob SHA-1 matched)`);
    }
    expectedHashes.get(file).gitBlob = gitBlob;
    await rename(temporary, destination);
    console.log(`Verified ${file} (${bytes} bytes; ${algorithm === "sha256" ? "SHA-256" : gitBlob ? "Git blob SHA-1" : "raw SHA-1"})`);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}
await writeFileJson(path.join(targetRoot, "download-manifest.json"), {
  modelId, revision, downloadedAt: new Date().toISOString(),
  files: Object.fromEntries([...expectedHashes.entries()].map(([file, value]) => [file, {
    size: value.size,
    hash: value.hash,
    algorithm: value.algorithm === "sha256" ? "sha256" : "sha1",
    gitBlob: value.gitBlob === true
  }]))
});
console.log(`Model downloaded and verified at models/${folder} (revision ${revision})`);

async function writeFileJson(file, value) {
  const { writeFile } = await import("node:fs/promises");
  await writeFile(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}
