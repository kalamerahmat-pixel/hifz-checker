import test from "node:test";
import assert from "node:assert/strict";
import { createLocalRecitationTranscriber } from "../src/adapters/local-recitation-transcriber.js";

function fakeMicrophone() {
  let active = false;
  return {
    get active() { return active; },
    async start() { active = true; return { sampleRate: 48000 }; },
    async stop() { if (!active) throw new Error("not recording"); active = false; return new Float32Array([0.1, 0.2]); },
    async dispose() { active = false; }
  };
}

test("requires model load before recording and returns transcript for review", async () => {
  const transcriber = createLocalRecitationTranscriber({
    pipelineFactory: async () => async () => ({ text: "بسم الله" }),
    microphoneFactory: fakeMicrophone
  });
  await assert.rejects(() => transcriber.startRecording(), /Load the local model/);
  await transcriber.loadModel();
  assert.equal(await transcriber.startRecording(), "recording");
  const result = await transcriber.stopAndTranscribe();
  assert.equal(result.text, "بسم الله");
  assert.deepEqual(result.tokens, ["بسم", "الله"]);
  assert.equal(result.source, "offline");
});

test("rejects stop without active recording", async () => {
  const transcriber = createLocalRecitationTranscriber({
    pipelineFactory: async () => async () => ({ text: "الله" }),
    microphoneFactory: fakeMicrophone
  });
  await transcriber.loadModel();
  await assert.rejects(() => transcriber.stopAndTranscribe(), /No active recording/);
});

test("dispose releases microphone and model adapter", async () => {
  let disposed = false;
  const transcriber = createLocalRecitationTranscriber({
    pipelineFactory: async () => async () => ({ text: "الله" }),
    microphoneFactory: fakeMicrophone,
    whisperFactory: () => ({
      status: "ready",
      async load() { return "ready"; },
      async transcribe() { return { text: "الله", tokens: ["الله"], source: "offline", isFinal: true }; },
      dispose() { disposed = true; }
    })
  });
  await transcriber.dispose();
  assert.equal(disposed, true);
});
