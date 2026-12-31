# Local recitation transcription orchestration

`src/adapters/local-recitation-transcriber.js` composes the AudioWorklet microphone adapter with the local Whisper adapter. The caller must explicitly load the model, explicitly start recording, and explicitly stop to transcribe one clip.

The returned transcript is for review only. It is not passed to the Hifz Checker mistake judgement loop and does not mark words as wrong. No local Transformers.js runtime or model weights are bundled yet, so the orchestration requires an injected local pipeline factory and the actual browser integration remains incomplete.

This one-clip design is intentional for the first prototype. Streaming recognition, chunked inference, transcript confidence handling, and live Hifz cursor integration require separate testing.
