import test from "node:test";
import assert from "node:assert/strict";
import { createMicrophoneCapture, MICROPHONE_WORKLET_PATH } from "../src/adapters/microphone-capture.js";

test("exposes a same-origin AudioWorklet processor path", () => {
  assert.equal(MICROPHONE_WORKLET_PATH, "./src/worklets/pcm-capture-processor.js");
});

test("requires microphone permission support and AudioWorklet", async () => {
  const noMic = createMicrophoneCapture({ navigatorRef: {}, AudioContextClass: class MockContext {} });
  await assert.rejects(() => noMic.start(), /Microphone capture is unavailable/);

  class MockContext {
    async close() { this.state = "closed"; }
  }
  MockContext.prototype.audioWorklet = {};
  const noWorklet = createMicrophoneCapture({
    navigatorRef: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } },
    AudioContextClass: MockContext
  });
  await assert.rejects(() => noWorklet.start(), /AudioWorklet is unavailable/);
});

test("rejects invalid recording duration", async () => {
  class MockContext {}
  MockContext.prototype.audioWorklet = {};
  const capture = createMicrophoneCapture({
    navigatorRef: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [] }) } },
    AudioContextClass: MockContext,
    maxSeconds: 31
  });
  await assert.rejects(() => capture.start(), /maxSeconds/);
});
