# Local Whisper browser adapter prototype

## What was implemented
`src/adapters/local-whisper-adapter.js` defines a provider adapter that:
- accepts a locally bundled pipeline factory;
- requires a same-origin relative model directory;
- requests local-files-only loading;
- accepts 16 kHz Float32 audio;
- returns finalized text and tokens through the shared offline ASR result contract;
- exposes runtime capability checks and a dispose method.

## What is not implemented
- Transformers.js runtime is not bundled.
- ONNX model files are not downloaded or committed.
- Microphone capture and audio resampling are not wired into the app.
- No transcript is connected to the live Hifz mistake judgement loop.
- No claim is made that the selected model works on the user's Android device.

## Next integration gates
1. Pin a compatible Transformers.js version and package its browser/WASM assets locally.
2. Verify the candidate model's repository files, tokenizer, ONNX graph names and generation configuration against that exact runtime version.
3. Download model assets only through an explicit setup flow and verify size/checksums.
4. Convert microphone audio to mono Float32 at 16 kHz and test on-device inference.
5. Add a separate review UI before any ASR output can affect mistake marking.
