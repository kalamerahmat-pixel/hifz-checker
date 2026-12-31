# Local ASR installation checker

`checkLocalAsrInstallation()` checks the downloaded model manifest, every required model file, the ONNX Runtime asset inventory, and each listed WASM file.

```js
import { checkLocalAsrInstallation } from "./src/core/local-asr-installation.js";
const report = await checkLocalAsrInstallation();
if (!report.ready) console.table(report.problems);
```

The checker uses same-origin `HEAD` requests and compares `Content-Length` when the server supplies it. The model downloader performs cryptographic digest verification during download; this browser-side checker does not re-hash downloaded files and must not be treated as a substitute for that verification.

`npm run prepare:wasm` writes `vendor/onnxruntime/runtime-assets.json` with the copied WASM filenames, byte sizes, and SHA-256 digests. The checker verifies that every indexed asset is reachable and has the expected size.

The checker does not download model files, run inference, or prove recognition accuracy. It only reports whether the expected local installation appears complete.