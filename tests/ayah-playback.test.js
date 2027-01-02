import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolveMistakePlaybackWord, buildAyahAudioUrl } from "../src/core/ayah-playback.js";

const words = [
  { su: 1, ay: 1, g: 1, n: "بسم" },
  { su: 1, ay: 1, g: 1, n: "الله" },
  { su: 1, ay: 2, g: 2, n: "الحمد" },
  { su: 1, ay: 2, g: 2, n: "لله" }
];

test("resolves a mid-ayah mistake to the first word of its ayah", () => {
  const target = resolveMistakePlaybackWord(words, 1);
  assert.equal(target.n, "بسم");
  assert.equal(target.ay, 1);
  const next = resolveMistakePlaybackWord(words, 3);
  assert.equal(next.n, "الحمد");
  assert.equal(next.ay, 2);
});

test("returns the word itself when it is already at ayah start", () => {
  assert.equal(resolveMistakePlaybackWord(words, 0).n, "بسم");
  assert.equal(resolveMistakePlaybackWord(words, 2).n, "الحمد");
});

test("handles empty or out-of-range input safely", () => {
  assert.equal(resolveMistakePlaybackWord([], 0), null);
  assert.equal(resolveMistakePlaybackWord(null, 0), null);
  assert.equal(resolveMistakePlaybackWord(words, 99).n, "بسم");
});

test("builds a safe ayah audio URL and rejects invalid input", () => {
  assert.equal(buildAyahAudioUrl({ g: 5 }), "https://cdn.islamic.network/quran/audio/128/ar.husary/5.mp3");
  assert.equal(buildAyahAudioUrl({ g: 5 }, "ar.alafasy"), "https://cdn.islamic.network/quran/audio/128/ar.alafasy/5.mp3");
  assert.equal(buildAyahAudioUrl({ g: 5 }, "../evil"), "https://cdn.islamic.network/quran/audio/128/ar.husary/5.mp3");
  assert.equal(buildAyahAudioUrl(null), null);
  assert.equal(buildAyahAudioUrl({}), null);
});

test("index.html plays the correct ayah from its first word on a mistake", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes("ayah-playback.js"));
  assert.ok(html.includes("resolveMistakePlaybackWord(words,words.indexOf(w))"));
  assert.ok(html.includes("buildAyahAudioUrl(playWord,reciterId())"));
  // Existing mistake trigger paths remain intact.
  assert.ok(html.includes("Mistake. Stop and repeat from the marked word."));
  assert.ok(html.includes("alarm(words[p],'Mistake')"));
});

test("service worker caches the new core modules", async () => {
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.ok(sw.includes("./src/core/recitation-diagnostics.js"));
  assert.ok(sw.includes("./src/core/ayah-playback.js"));
});
