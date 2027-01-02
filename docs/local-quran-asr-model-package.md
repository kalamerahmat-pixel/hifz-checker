# Local Quran Whisper model package

## Selected upstream export

`onnx-community/whisper-base-ar-quran-ONNX` is an Apache-2.0 Transformers.js ONNX export. Its model card lists a quantized encoder (about 22.1 MB) and quantized merged decoder (about 75.7 MB), plus tokenizer/configuration assets. The app selects the q8 graph variants explicitly.

Upstream: https://huggingface.co/onnx-community/whisper-base-ar-quran-ONNX

## Expected directory

Place the upstream repository files under:

```
models/
  whisper-base-ar-quran-onnx/
    config.json
    generation_config.json
    preprocessor_config.json
    tokenizer.json
    tokenizer_config.json
    special_tokens_map.json
    added_tokens.json
    vocab.json
    merges.txt
    normalizer.json
    onnx/
      encoder_model_quantized.onnx
      decoder_model_merged_quantized.onnx
```

The Transformers.js runtime is configured with `env.localModelPath` pointing at the app-level `models/` directory and uses the folder name `whisper-base-ar-quran-onnx` as its local model identifier.\n\nThe complete file list is encoded in `src/core/local-asr-model-manifest.js`. A missing file must be treated as an incomplete installation.

## Important

- The weights alone are about 97.8 MB; the full package is larger.
- Do not commit the binary weights through the GitHub Contents API.
- The downloader records upstream SHA-256 (LFS files) or Git blob SHA-1 (ordinary Git files) plus byte size in `download-manifest.json` and verifies them at install time. The browser installation checker verifies reachability and manifest shape only; it does not re-hash assets in the browser.
- The app must not fall back to remote model downloads during inference.
- Model output is transcription only, not Tajweed judgement or an authoritative Hifz error decision.
- Confirm the exact Transformers.js local directory resolution and run a real offline browser smoke test before declaring the model installed.

## One-command local installation

For a complete setup, install dependencies and run:

```sh
npm install
npm run install:quran-asr
```

The installer runs the model downloader first, then copies the installed ONNX Runtime WASM binaries, and finally performs a local post-install verification. It checks every required model file against the recorded upstream digest and size, then checks each copied WASM file against its SHA-256 inventory. It stops immediately if either preparation step or a verification check fails.

This is a Node.js development/package-preparation workflow. It does not download model files from the browser, and it does not mean that browser inference has been validated. The resulting `models/` and `vendor/` assets must be included in the deployed package before the browser-side installation checker can report them as present.

## Download and verify the upstream model

After `npm install`, run:

```sh
npm run download:quran-model
```

The downloader queries the Hugging Face model API, resolves the current repository revision to an immutable commit SHA, reads each required file's upstream LFS SHA-256 or Git blob SHA-1 and byte size, downloads from that exact revision, and verifies size plus the upstream SHA-256 (LFS files) or Git blob SHA-1 (ordinary Git files) before moving each file into place. It refuses files without a SHA-256 digest. It writes a local `download-manifest.json` recording the resolved revision and verified file hashes.

The downloader requires internet access for the initial model download. Once the verified files and ONNX Runtime WASM assets are packaged into the app, inference can be tested offline. The downloaded model files are not committed to Git.
