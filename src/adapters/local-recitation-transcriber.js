import { createMicrophoneCapture } from "./microphone-capture.js";
import { createLocalWhisperAdapter } from "./local-whisper-adapter.js";

// Explicit, user-triggered, one-clip workflow. This does not connect ASR output
// to Hifz mistake judgement; callers receive a transcript for review only.
export function createLocalRecitationTranscriber({
  pipelineFactory,
  modelPath,
  device = "wasm",
  microphoneOptions = {},
  microphoneFactory = createMicrophoneCapture,
  whisperFactory = createLocalWhisperAdapter
} = {}) {
  const microphone = microphoneFactory(microphoneOptions);
  const whisper = whisperFactory({ pipelineFactory, modelPath, device });
  let recording = false;
  let busy = false;

  return {
    get status() {
      if (busy) return "processing";
      if (recording) return "recording";
      return whisper.status;
    },
    async loadModel() {
      return whisper.load();
    },
    async startRecording() {
      if (busy || recording) throw new Error("Transcriber is busy");
      if (whisper.status !== "ready") throw new Error("Load the local model before recording");
      await microphone.start();
      recording = true;
      return "recording";
    },
    async stopAndTranscribe(options = {}) {
      if (!recording || busy) throw new Error("No active recording");
      busy = true;
      recording = false;
      try {
        const audio = await microphone.stop();
        return await whisper.transcribe(audio, options);
      } finally {
        busy = false;
      }
    },
    async dispose() {
      recording = false;
      busy = false;
      await microphone.dispose();
      whisper.dispose();
      return "idle";
    }
  };
}
