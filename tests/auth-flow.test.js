import test from "node:test";
import assert from "node:assert/strict";
import { planAfterRedirect, googleProviderParameters, mapAuthError, AUTH_REDIRECT_TARGET } from "../src/core/auth-flow.js";

test("new or existing Google user after redirect navigates back to the app", () => {
  const user = { uid: "u1", email: "a@example.com", emailVerified: true, providerData: [{ providerId: "google.com" }] };
  const plan = planAfterRedirect({ user });
  assert.equal(plan.action, "navigate");
  assert.equal(plan.user.uid, "u1");
  assert.equal(plan.reason, "redirect-user");
});

test("no redirect result or null user stays on the auth page", () => {
  assert.equal(planAfterRedirect(null).action, "stay");
  assert.equal(planAfterRedirect({}).action, "stay");
  assert.equal(planAfterRedirect({ user: null }).action, "stay");
  assert.equal(planAfterRedirect(undefined).reason, "no-redirect-user");
});

test("anonymous users are not treated as signed in", () => {
  const plan = planAfterRedirect({ user: { uid: "x", isAnonymous: true } });
  assert.equal(plan.action, "stay");
  assert.equal(plan.reason, "anonymous-user");
});

test("Google provider asks for account selection", () => {
  assert.deepEqual(googleProviderParameters(), { prompt: "select_account" });
});

test("auth errors map to understandable messages including Google redirect failures", () => {
  assert.match(mapAuthError({ code: "auth/unauthorized-domain" }).message, /Authorized domains/);
  assert.match(mapAuthError({ code: "auth/operation-not-allowed" }).message, /Sign-in method/);
  assert.match(mapAuthError({ code: "auth/network-request-failed" }).message, /Network error/);
  assert.match(mapAuthError({ code: "auth/account-exists-with-different-credential" }).message, /another sign-in method/);
  assert.equal(mapAuthError(new Error("Unsupported role")).message, "Unsupported role");
  assert.match(mapAuthError({ code: "auth/weird" }).message, /Sign-in failed/);
  assert.equal(AUTH_REDIRECT_TARGET, "../index.html");
});

test("Firestore permission-denied explains the rules deployment requirement", () => {
  assert.match(mapAuthError({ code: "permission-denied" }).message, /Firestore security rules/);
});

test("auth.js guards redirect completion and keeps sign-out available", async () => {
  const { readFile } = await import("node:fs/promises");
  const auth = await readFile(new URL("../preview/auth.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../preview/auth.html", import.meta.url), "utf8");
  assert.ok(auth.includes("getRedirectResult(auth)"));
  assert.ok(auth.includes("resolveRedirectOutcome(result)"));
  assert.ok(auth.includes("provider.setCustomParameters(googleProviderParameters())"));
  assert.ok(auth.includes("finishing"));
  assert.ok(auth.includes("signOut(auth)"));
  assert.ok(html.includes('id="signOutBtn"'));
  assert.ok(html.includes('id="signedInAs"'));
  // A restored authenticated session must complete sign-in even when
  // getRedirectResult() is null; this prevents the sign-in page loop.
  const obsStart = auth.indexOf("onAuthStateChanged(auth, user =>");
  const obsBlock = auth.slice(obsStart, obsStart + 700);
  assert.ok(obsBlock.includes("completeSignIn(app, user)"));
  assert.ok(obsBlock.includes("user.isAnonymous !== true"));
});

test("new Google user registration and existing Google user login both complete the profile step", async () => {
  const { planAfterRedirect } = await import("../src/core/auth-flow.js");
  const newUser = { uid: "new1", email: "new@example.com", emailVerified: true, displayName: "New", providerData: [{ providerId: "google.com" }] };
  const oldUser = { uid: "old1", email: "old@example.com", emailVerified: true, providerData: [{ providerId: "google.com" }] };
  assert.equal(planAfterRedirect({ user: newUser }).action, "navigate");
  assert.equal(planAfterRedirect({ user: oldUser }).action, "navigate");
});

test("guest mode: index.html still has no Firebase import and judging functions intact", async () => {
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(/gstatic\.com\/firebasejs|firebase-auth|firebase-app/.test(html), false);
  assert.ok(html.includes("function check(t,unsure)"));
  assert.ok(html.includes("function track(t,unsure)"));
  assert.ok(html.includes("function judge(limit)"));
});

test("Firestore rules keep profile ownership and role escalation blocked", async () => {
  const { readFile } = await import("node:fs/promises");
  const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.ok(rules.includes("request.auth.uid == uid"));
  assert.ok(rules.includes("request.resource.data.role == resource.data.role"));
  assert.ok(rules.includes("request.resource.data.role == 'student'"));
  assert.ok(rules.includes("allow read, write: if false;"));
});

test("redirect outcome distinguishes navigate, stay, and error", async () => {
  const { resolveRedirectOutcome } = await import("../src/core/auth-flow.js");
  assert.equal(resolveRedirectOutcome({ user: { uid: "u1" } }).action, "navigate");
  assert.equal(resolveRedirectOutcome(null).action, "stay");
  assert.equal(resolveRedirectOutcome(undefined).action, "stay");
  const err = resolveRedirectOutcome(null, { code: "auth/unauthorized-domain" });
  assert.equal(err.action, "error");
  assert.match(err.message, /Authorized domains/);
});

test("diagnostic line is readable and never includes secrets", async () => {
  const { describeAuthDiagnostic } = await import("../src/core/auth-flow.js");
  const line = describeAuthDiagnostic("redirect-result", { action: "stay", reason: "no-redirect-user", uid: null, empty: "" });
  assert.ok(line.startsWith("step=redirect-result"));
  assert.ok(line.includes("action=stay"));
  assert.equal(line.includes("undefined"), false);
  assert.equal(line.includes("null"), false);
});

test("auth.js surfaces Firebase diagnostics and never silently returns to sign-in", async () => {
  const { readFile } = await import("node:fs/promises");
  const auth = await readFile(new URL("../preview/auth.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../preview/auth.html", import.meta.url), "utf8");
  assert.ok(auth.includes("showDiag(\"redirect-result\""));
  assert.ok(auth.includes("showDiag(\"redirect-error\""));
  assert.ok(auth.includes("showDiag(\"profile-failed\""));
  assert.ok(auth.includes("resolveRedirectOutcome(result)"));
  assert.ok(html.includes('id="authDiag"'));
  // Firestore rules denial must not trap the user on the sign-in page.
  assert.ok(auth.includes("code === \"permission-denied\""));
  assert.ok(auth.includes("location.replace(AUTH_REDIRECT_TARGET)"));
});

test("service worker serves navigation and auth fresh from network (no stale redirect replay)", async () => {
  const { readFile } = await import("node:fs/promises");
  const sw = await readFile(new URL("../sw.js", import.meta.url), "utf8");
  assert.ok(sw.includes("hifz-checker-shell-v13"));
  assert.ok(sw.includes("isNavigation"));
  assert.ok(sw.includes("request.mode==='navigate'"));
  assert.ok(sw.includes("preview/auth.js"));
});
