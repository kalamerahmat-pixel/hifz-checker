# Bundled Transformers.js runtime adapter

The runtime adapter lazily imports the npm package `@huggingface/transformers`. The package is pinned in `package.json`; no CDN import is used.

Before constructing a pipeline it sets:
- `env.allowRemoteModels = false`
- `env.allowLocalModels = true`
- `env.localModelPath` to the app's local `models/` directory

Every pipeline request must also set `local_files_only: true`. Missing model files should fail rather than silently falling back to the Hugging Face Hub.

## Important limitations

This commit adds the runtime bridge, not the binary model assets. The exact ONNX model repository layout, tokenizer/config files, WASM runtime assets, and Android browser compatibility still need to be packaged and validated. Do not report offline ASR as operational until an end-to-end test proves that it works with network disabled.
