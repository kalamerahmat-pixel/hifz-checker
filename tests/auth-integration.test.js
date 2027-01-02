import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("index.html exposes a Sign in link without gating guest mode", async () => {
  const html = await read("index.html");
  assert.ok(html.includes('href="preview/auth.html"'));
  assert.ok(html.includes("Sign in"));
  // Guest flow must remain independent of auth: judging entry points stay present.
  assert.ok(html.includes("function check(t,unsure)"));
  assert.ok(html.includes("function track(t,unsure)"));
  assert.ok(html.includes("function judge(limit)"));
  // No Firebase import in the main page: auth is not loaded for guests.
  assert.equal(/gstatic\.com\/firebasejs|firebase-auth|firebase-app/.test(html), false);
});

test("auth uses Android-safe redirect flow with popup fallback", async () => {
  const auth = await read("preview/auth.js");
  assert.ok(auth.includes("signInWithRedirect(auth, provider)"));
  assert.ok(auth.includes("getRedirectResult(auth)"));
  assert.ok(auth.includes("signInWithPopup(auth, provider)"));
  assert.ok(auth.includes('location.replace(AUTH_REDIRECT_TARGET)'));
});

test("auth module never stores secrets or service-account keys", async () => {
  const auth = await read("preview/auth.js");
  const config = await read("preview/firebase-config.js");
  const combined = auth + config;
  assert.equal(/gho_[A-Za-z0-9]+|ghp_[A-Za-z0-9]+|-----BEGIN [A-Z ]*PRIVATE KEY-----|AIza[0-9A-Za-z_-]{40,}/.test(combined), false);
  assert.equal(/serviceAccount|private_key|client_secret/i.test(combined), false);
});

test("firestore.rules defaults to deny and locks user ownership and role", async () => {
  const rules = await read("firestore.rules");
  assert.ok(rules.includes("allow read, write: if false;"));
  assert.ok(rules.includes("request.auth.uid == uid"));
  assert.ok(rules.includes("request.resource.data.role == resource.data.role"));
  assert.ok(rules.includes("request.resource.data.role == 'student'"));
  assert.ok(rules.includes("allow delete: if false;"));
});
