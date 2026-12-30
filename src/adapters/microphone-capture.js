import { mergeFloat32Chunks, resampleToMono16k } from "../core/audio-resampler.js";

export const MICROPHONE_WORKLET_PATH = "./src/worklets/pcm-capture-processor.js";

export function createMicrophoneCapture({
  navigatorRef = globalThis.navigator,
  AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext,
  maxSeconds = 30,
  workletPath = MICROPHONE_WORKLET_PATH
} = {}) {
  let stream = null, context = null, source = null, processor = null;
  let chunks = [], sampleRate = 0, active = false, sampleCount = 0;

  async function cleanup() {
    active = false;
    if (processor) {
      processor.port.onmessage = null;
      try { processor.disconnect(); } catch {}
    }
    if (source) { try { source.disconnect(); } catch {} }
    if (stream) stream.getTracks().forEach(track => track.stop());
    if (context && context.state !== "closed") await context.close();
    stream = context = source = processor = null;
  }

  async function start() {
    if (stream) throw new Error("Microphone capture is already active");
    if (!navigatorRef?.mediaDevices?.getUserMedia) throw new Error("Microphone capture is unavailable in this browser");
    if (!AudioContextClass) throw new Error("Web Audio API is unavailable");
    if (!AudioContextClass.prototype?.audioWorklet) throw new Error("AudioWorklet is unavailable in this browser");
    if (!Number.isFinite(maxSeconds) || maxSeconds <= 0 || maxSeconds > 30) throw new RangeError("maxSeconds must be between 0 and 30");

    stream = await navigatorRef.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });
    try {
      context = new AudioContextClass();
      await context.audioWorklet.addModule(workletPath);
      await context.resume();
      sampleRate = context.sampleRate;
      source = context.createMediaStreamSource(stream);
      processor = new AudioWorkletNode(context, "hifz-pcm-capture", {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1]
      });
      chunks = [];
      sampleCount = 0;
      active = true;
      processor.port.onmessage = event => {
        if (!active || !(event.data instanceof Float32Array)) return;
        const remaining = Math.ceil(maxSeconds * sampleRate) - sampleCount;
        if (remaining <= 0) { active = false; return; }
        const part = event.data.length > remaining ? event.data.slice(0, remaining) : event.data;
        chunks.push(part);
        sampleCount += part.length;
        if (sampleCount >= Math.ceil(maxSeconds * sampleRate)) active = false;
      };
      source.connect(processor);
      processor.connect(context.destination);
      return { sampleRate, maxSeconds, worklet: true };
    } catch (error) {
      await cleanup();
      throw error;
    }
  }

  async function stop() {
    if (!stream) throw new Error("Microphone capture is not active");
    const capturedChunks = chunks;
    const rate = sampleRate;
    await cleanup();
    chunks = [];
    sampleCount = 0;
    const raw = mergeFloat32Chunks(capturedChunks, Math.ceil(maxSeconds * rate));
    return resampleToMono16k(raw, rate);
  }

  return {
    get active() { return active; },
    start,
    stop,
    async dispose() {
      chunks = [];
      sampleCount = 0;
      if (stream) await cleanup();
    }
  };
}
