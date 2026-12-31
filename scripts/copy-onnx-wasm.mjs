import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readdir, mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRequire = createRequire(import.meta.url);
const transformersEntry = projectRequire.resolve("@huggingface/transformers");
const runtimeRequire = createRequire(transformersEntry);
const ortEntry = runtimeRequire.resolve("onnxruntime-web");
let ortRoot = path.dirname(ortEntry);

async function findPackageRoot(start) {
  let current = start;
  while (true) {
    try {
      const metadata = JSON.parse(await readFile(path.join(current, "package.json"), "utf8"));
      if (metadata.name === "onnxruntime-web") return current;
    } catch {}
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

ortRoot = await findPackageRoot(ortRoot);
if (!ortRoot) throw new Error("Could not locate onnxruntime-web package root");

async function collectWasm(directory) {
  const found = [];
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, item.name);
    if (item.isDirectory()) found.push(...await collectWasm(full));
    else if (item.isFile() && (item.name.endsWith(".wasm") || /^ort-wasm.*\.mjs$/.test(item.name))) found.push(full);
  }
  return found;
}

const wasmFiles = await collectWasm(ortRoot);
if (wasmFiles.length === 0) throw new Error("No ONNX Runtime WASM binaries found in installed dependency");
const destination = path.resolve(here, "../vendor/onnxruntime");
await mkdir(destination, { recursive: true });
const assets = [];
const basenameOwners = new Map();
for (const file of wasmFiles) {
  const name = path.basename(file);
  const previous = basenameOwners.get(name);
  if (previous) {
    throw new Error(`WASM basename collision: ${previous} and ${file} both map to ${name}`);
  }
  basenameOwners.set(name, file);
}
for (const file of wasmFiles) {
  const name = path.basename(file);
  const target = path.join(destination, name);
  await copyFile(file, target);
  const bytes = await readFile(target);
  assets.push({ path: name, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
}
assets.sort((a, b) => a.path.localeCompare(b.path));
await writeFile(path.join(destination, "runtime-assets.json"), JSON.stringify({ package: "onnxruntime-web", files: assets }, null, 2) + "\n", "utf8");
console.log(`Copied and indexed ${wasmFiles.length} ONNX Runtime WASM file(s) to vendor/onnxruntime`);
