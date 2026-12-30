# Bundled Transformers.js runtime adapter

The runtime adapter lazily imports the npm package `@huggingface/transformers`. It does not import the runtime from a CDN.

Before constructing a pipeline it sets:
- `env.allowRemoteModels = false`
- `env.allowLocalModels = true`
- `env.localModelPath` to the app's local `models/` directory
- `env.backends.onnx.wasm.wasmPaths` to the app's local `vendor/onnxruntime/` directory

Every pipeline request must also set `local_files_only: true`. Missing local model files or WASM runtime files must fail rather than silently falling back to the Hugging Face Hub or a CDN.

## Required local runtime assets

The ONNX Runtime Web WASM binaries shipped as dependencies must be copied into `vendor/onnxruntime/` during the build/package step. The exact filenames depend on the resolved ONNX Runtime Web dependency version; copy the package's actual WASM assets rather than guessing names. This repository currently does not contain those binaries.

## Important limitations

This commit configures the runtime paths, not the binary model assets or WASM files. The exact ONNX model repository layout, WASM assets, and Android browser compatibility still need to be packaged and validated. Do not report offline ASR as operational until an end-to-end test proves that it works with network disabled.
