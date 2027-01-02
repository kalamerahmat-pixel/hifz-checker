import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("Android validation checklist covers every required section", async () => {
  const doc = await read("docs/android-chrome-validation.md");
  for (const section of ["## A. Model installation check", "## B. Local model loading", "## C. Microphone permission", "## D. Recording and transcription", "## E. Internet disabled during inference", "## F. Retry after failure", "## G. Low-memory device behavior", "## H. Guest mode & existing Hifz judging regression"]) {
    assert.ok(doc.includes(section), "missing " + section);
  }
  assert.ok(doc.includes("not yet executed"));
});

test("device test harness exists and is not linked into the judging path", async () => {
  const html = await read("preview/device-test.html");
  const js = await read("preview/device-test.js");
  assert.ok(html.includes("device-test.js"));
  assert.ok(js.includes("secure-context"));
  assert.ok(js.includes("webassembly"));
  assert.ok(js.includes("service-worker"));
  assert.ok(js.includes("media-devices"));
  assert.ok(js.includes("audio-worklet"));
  const index = await read("index.html");
  assert.equal(/device-test\.js/.test(index), false);
});

test("raw ASR output is still not connected to the production judging engine", async () => {
  const index = await read("index.html");
  assert.equal(/asr-judging-bridge/.test(index), false);
  assert.ok(index.includes("function check(t,unsure)"));
  assert.ok(index.includes("function track(t,unsure)"));
});
