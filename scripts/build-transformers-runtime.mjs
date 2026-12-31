import { createRequire } from "node:module";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const entry = require.resolve("@huggingface/transformers");
const outfile = fileURLToPath(new URL("../vendor/transformers/transformers-runtime.js", import.meta.url));

await build({
  entryPoints: [entry],
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  outfile,
  packages: "bundle",
  sourcemap: false,
  legalComments: "none"
});
console.log("Bundled @huggingface/transformers browser runtime:", path.relative(process.cwd(), outfile));
