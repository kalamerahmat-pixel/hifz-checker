import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("Firebase CLI config exists and points at the hifz-checker project", async () => {
  const firebaseJson = JSON.parse(await read("firebase.json"));
  assert.equal(firebaseJson.firestore.rules, "firestore.rules");
  const rc = JSON.parse(await read(".firebaserc"));
  assert.equal(rc.projects.default, "hifz-checker");
});

test("Firestore rules require a verified email on profile create and update", async () => {
  const rules = await read("firestore.rules");
  const matches = rules.match(/request\.auth\.token\.email_verified == true/g) || [];
  assert.ok(matches.length >= 2);
  assert.ok(rules.includes("request.resource.data.role == 'student'"));
  assert.ok(rules.includes("request.resource.data.role == resource.data.role"));
});

test("auth does not retry a popup the user deliberately closed", async () => {
  const auth = await read("preview/auth.js");
  const retryLine = auth.split("\n").find(line => line.includes("operation-not-supported|redirect|popup-blocked"));
  assert.ok(retryLine);
  assert.equal(/popup-closed-by-user/.test(retryLine), false);
  assert.ok(retryLine.includes("popup-blocked"));
});

test("Firebase SDK CDN imports are version-pinned", async () => {
  const auth = await read("preview/auth.js");
  const versions = [...auth.matchAll(/https:\/\/www\.gstatic\.com\/firebasejs\/([0-9.]+)\//g)].map(m => m[1]);
  assert.ok(versions.length > 0);
  assert.ok(versions.every(v => v === "10.14.1"));
});
