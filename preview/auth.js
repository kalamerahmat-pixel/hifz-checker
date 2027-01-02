import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect, getRedirectResult, sendEmailVerification, sendPasswordResetEmail, updateProfile, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";
import { ensureStudentProfile } from "./user-profile.js";
import { planAfterRedirect, resolveRedirectOutcome, googleProviderParameters, mapAuthError, describeAuthDiagnostic, AUTH_REDIRECT_TARGET } from "../src/core/auth-flow.js";

const $ = id => document.getElementById(id);
const status = $("status");
const diag = $("authDiag");
const form = $("authForm");
let mode = "login";
let auth;
let finishing = false;
const configReady = firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_") && firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("YOUR_");

function message(text, kind="") { status.textContent = text; status.className = "status " + kind; }
function showDiag(step, detail) {
  const line = describeAuthDiagnostic(step, detail);
  console.error("[auth]", line);
  if (diag) { diag.textContent = line; diag.hidden = false; }
}
function setMode(next) {
  mode = next;
  $("loginTab").classList.toggle("active", mode === "login");
  $("signupTab").classList.toggle("active", mode === "signup");
  $("nameWrap").classList.toggle("hidden", mode !== "signup");
  $("submitBtn").textContent = mode === "login" ? "Sign in" : "Create account";
  $("resetBtn").classList.toggle("hidden", mode !== "login");
  $("password").autocomplete = mode === "login" ? "current-password" : "new-password";
  message("");
}
$("loginTab").addEventListener("click", () => setMode("login"));
$("signupTab").addEventListener("click", () => setMode("signup"));

function showError(error) {
  const mapped = mapAuthError(error);
  message(mapped.message, "error");
  showDiag("error", { code: mapped.code, message: error?.message });
}

// Create/load the Firestore profile for a signed-in Google or email user, then
// return to the app. Guarded so the redirect result and auth observer never
// race into a double navigation. Profile problems never block a signed-in
// Google user from entering the app; the app reads the profile when needed.
async function completeSignIn(app, user) {
  if (!user || finishing) return;
  finishing = true;
  try {
    await ensureStudentProfile(app, user);
    showDiag("profile", { uid: user.uid, ok: true });
    location.replace(AUTH_REDIRECT_TARGET);
  } catch (error) {
    const code = String(error?.code || "");
    showDiag("profile-failed", { code, message: error?.message });
    if (code === "permission-denied") {
      // Rules not deployed / denied: tell the user, but still let them in.
      message("Signed in, but your profile could not be saved (Firestore rules). Continuing to the app.", "success");
      location.replace(AUTH_REDIRECT_TARGET);
    } else {
      finishing = false;
      showError(error);
    }
  }
}

if (!configReady) {
  message("Setup required: add your Firebase Web App configuration in firebase-config.js. Authentication is not active yet.", "error");
  $("submitBtn").disabled = true;
  $("googleBtn").disabled = true;
  $("resetBtn").disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  // Handle the return from signInWithRedirect. Runs on every page load; if
  // there is no pending redirect it resolves to null and we stay put.
  showDiag("init", { authDomain: firebaseConfig.authDomain, origin: location.origin, path: location.pathname });
  getRedirectResult(auth).then(result => {
    const outcome = resolveRedirectOutcome(result);
    showDiag("redirect-result", { action: outcome.action, reason: outcome.reason, uid: result?.user?.uid });
    if (outcome.action === "navigate") return completeSignIn(app, outcome.user);
    if (outcome.action === "error") { message(outcome.message, "error"); }
  }).catch(error => {
    showDiag("redirect-error", { code: error?.code, message: error?.message });
    showError(error);
  });

  // Persisted sessions: show who is signed in and allow sign-out. Navigation
  // happens only after a fresh sign-in (redirect result, Google button, form).
  onAuthStateChanged(auth, user => {
    const box = $("signedInAs");
    const out = $("signOutBtn");
    if (user && box) {
      box.textContent = "Signed in as " + (user.email || user.displayName || user.uid);
      box.classList.remove("hidden");
      out?.classList.remove("hidden");
      showDiag("auth-state", { uid: user.uid, provider: user.providerData?.[0]?.providerId });
      // getRedirectResult() is null when Firebase has already restored a
      // persisted session. Treat that authenticated session as a completed
      // sign-in so users are not stranded on the auth page.
      if (!finishing && user.isAnonymous !== true) void completeSignIn(app, user);
    } else {
      box?.classList.add("hidden");
      out?.classList.add("hidden");
      showDiag("auth-state", { uid: null });
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    const email = $("email").value.trim();
    const password = $("password").value;
    const name = $("displayName").value.trim();
    $("submitBtn").disabled = true;
    message(mode === "login" ? "Signing in…" : "Creating your account…");
    try {
      if (mode === "signup") {
        if (!name) throw new Error("Please enter your name.");
        const credential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(credential.user, { displayName: name });
        await sendEmailVerification(credential.user);
        message("Account created. Verify your email, then return here and sign in.", "success");
        await signOut(auth);
        setMode("login");
      } else {
        const credential = await signInWithEmailAndPassword(auth, email, password);
        if (!credential.user.emailVerified) {
          await sendEmailVerification(credential.user);
          await signOut(auth);
          throw new Error("Please verify your email. A new verification link has been sent.");
        }
        await completeSignIn(app, credential.user);
      }
    } catch (error) {
      showError(error);
    } finally {
      $("submitBtn").disabled = false;
    }
  });

  $("googleBtn").addEventListener("click", async () => {
    $("googleBtn").disabled = true;
    message("Opening Google sign-in…");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters(googleProviderParameters());
    try {
      await signInWithRedirect(auth, provider);
    } catch (error) {
      const code = String(error?.code || error?.message || "");
      showDiag("google-redirect-error", { code, message: error?.message });
      if (/operation-not-supported|redirect|popup-blocked/i.test(code) && typeof signInWithPopup === "function") {
        try {
          const result = await signInWithPopup(auth, provider);
          await completeSignIn(app, result.user);
        } catch (fallbackError) {
          showDiag("google-popup-error", { code: fallbackError?.code, message: fallbackError?.message });
          showError(fallbackError);
        }
      } else {
        showError(error);
      }
      $("googleBtn").disabled = false;
    }
  });

  $("signOutBtn")?.addEventListener("click", async () => {
    try {
      await signOut(auth);
      message("Signed out.", "success");
    } catch (error) { showError(error); }
  });

  $("resetBtn").addEventListener("click", async () => {
    const email = $("email").value.trim();
    if (!email) return message("Enter your email address first.", "error");
    try {
      await sendPasswordResetEmail(auth, email);
      message("Password reset link sent. Check your inbox.", "success");
    } catch (error) { showError(error); }
  });
}
