# Microphone capture and 16 kHz resampling

## Prototype
The microphone adapter requests permission only after an explicit call to `start()`. It captures mono Float32 PCM using Web Audio, caps capture at 30 seconds, stops media tracks and closes the AudioContext on stop/dispose, then resamples to 16 kHz for the Whisper adapter.

## Browser considerations
- Use HTTPS or localhost; microphone access is unavailable on ordinary insecure origins.
- ScriptProcessorNode is deprecated. This is a compatibility prototype, not the final production audio path. Prefer AudioWorklet for a production implementation.
- Echo cancellation, noise suppression and automatic gain control are disabled by default to avoid modifying recitation audio; device/browser behavior may still vary.
- The current capture adapter is not connected to the main Hifz Checker UI and does not trigger model inference.
- No audio is uploaded by this adapter; it only returns an in-memory Float32Array to its caller.

## Test
The pure resampler and chunk-merging functions are covered by Node tests. Real microphone behavior must be verified on target Android browsers with explicit permission and device testing.
