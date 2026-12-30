import { mergeFloat32Chunks, resampleToMono16k } from "../core/audio-resampler.js";

export function createMicrophoneCapture({
  navigatorRef = globalThis.navigator,
  AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext,
  maxSeconds = 30,
  bufferSize = 4096
} = {}) {
  let stream = null, context = null, source = null, processor = null, chunks = [], sampleRate = 0, active = false;

  async function start() {
    if (active) throw new Error("Microphone capture is already active");
    if (!navigatorRef?.mediaDevices?.getUserMedia) throw new Error("Microphone capture is unavailable in this browser");
    if (!AudioContextClass) throw new Error("Web Audio API is unavailable");
    stream = await navigatorRef.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    try {
      context = new AudioContextClass();
      await context.resume();
      sampleRate = context.sampleRate;
      source = context.createMediaStreamSource(stream);
      processor = context.createScriptProcessor(bufferSize, 1, 1);
      chunks = [];
      active = true;
      processor.onaudioprocess = event => {
        if (!active) return;
        const channel = event.inputBuffer.getChannelData(0);
        chunks.push(new Float32Array(channel));
        const limit = Math.ceil(maxSeconds * sampleRate);
        if (chunks.reduce((sum, chunk) => sum + chunk.length, 0) >= limit) active = false;
      };
      source.connect(processor);
      processor.connect(context.destination);
      return { sampleRate, maxSeconds };
    } catch (error) {
      await cleanup();
      throw error;
    }
  }

  async function cleanup() {
    active = false;
    if (processor) {
      processor.onaudioprocess = null;
      try { processor.disconnect(); } catch {}
    }
    if (source) { try { source.disconnect(); } catch {} }
    if (stream) stream.getTracks().forEach(track => track.stop());
    if (context && context.state !== "closed") await context.close();
    stream = context = source = processor = null;
  }

  async function stop() {
    if (!stream) throw new Error("Microphone capture is not active");
    const capturedChunks = chunks;
    const rate = sampleRate;
    await cleanup();
    chunks = [];
    const raw = mergeFloat32Chunks(capturedChunks, Math.ceil(maxSeconds * rate) + bufferSize);
    return resampleToMono16k(raw, rate);
  }

  return {
    get active() { return active; },
    start,
    stop,
    async dispose() { chunks = []; if (stream) await cleanup(); }
  };
}
