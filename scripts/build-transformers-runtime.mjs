import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import path from "node:path";

const outfile = fileURLToPath(new URL("../vendor/transformers/transformers-runtime.js", import.meta.url));

// Build a tiny explicit ESM facade instead of bundling the package's browser
// entry directly. This guarantees that the deployed module exposes the two
// public APIs consumed by the app as named exports.
const entrySource = `
  import { pipeline, env } from "@huggingface/transformers";
  export { pipeline, env };
`;

await build({
  stdin: {
    contents: entrySource,
    resolveDir: process.cwd(),
    sourcefile: "transformers-runtime-entry.js",
    loader: "js"
  },
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  outfile,
  packages: "bundle",
  sourcemap: false,
  legalComments: "none"
});
console.log("Bundled Transformers.js ESM facade:", path.relative(process.cwd(), outfile));
