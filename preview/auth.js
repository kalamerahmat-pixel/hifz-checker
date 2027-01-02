import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect, getRedirectResult, sendEmailVerification, sendPasswordResetEmail, updateProfile, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";
import { ensureStudentProfile } from "./user-profile.js";

const $ = id => document.getElementById(id);
const status = $("status");
const form = $("authForm");
let mode = "login";
let auth;
const configReady = firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith("YOUR_") && firebaseConfig.projectId && !firebaseConfig.projectId.startsWith("YOUR_");

function message(text, kind="") { status.textContent = text; status.className = "status " + kind; }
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

function friendlyError(error) {
  const map = {
    "auth/invalid-email":"Enter a valid email address.",
    "auth/user-not-found":"No account found for this email.",
    "auth/wrong-password":"Incorrect email or password.",
    "auth/invalid-credential":"Email or password is incorrect.",
    "auth/email-already-in-use":"An account already exists with this email.",
    "auth/weak-password":"Use a stronger password (at least 8 characters).",
    "auth/popup-closed-by-user":"Google sign-in was cancelled.",
    "auth/unauthorized-domain":"Add this website domain in Firebase Authentication → Settings → Authorized domains.",
    "auth/too-many-requests":"Too many attempts. Wait and try again."
  };
  return map[error.code] || "Authentication failed. Check your connection and Firebase settings, then try again.";
}

if (!configReady) {
  message("Setup required: add your Firebase Web App configuration in firebase-config.js. Authentication is not active yet.", "error");
  $("submitBtn").disabled = true;
  $("googleBtn").disabled = true;
  $("resetBtn").disabled = true;
} else {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  onAuthStateChanged(auth, user => {
    if (user && (user.emailVerified || user.providerData.some(provider => provider.providerId === "google.com"))) location.replace("../index.html");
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
        await ensureStudentProfile(app, credential.user);
        location.replace("../index.html");
      }
    } catch (error) {
      message(error.message && !error.code ? error.message : friendlyError(error), "error");
    } finally {
      $("submitBtn").disabled = false;
    }
  });

  // Android Chrome blocks popups; prefer redirect flow and fall back to popup
  // only when redirect is unavailable or fails before leaving the page.
  const finishGoogle = async user => {
    if (!user) return;
    await ensureStudentProfile(app, user);
    location.replace("../index.html");
  };
  getRedirectResult(auth).then(result => finishGoogle(result?.user)).catch(error => message(friendlyError(error), "error"));
  $("googleBtn").addEventListener("click", async () => {
    $("googleBtn").disabled = true;
    const provider = new GoogleAuthProvider();
    try {
      if (typeof signInWithRedirect === "function") {
        await signInWithRedirect(auth, provider);
        return;
      }
      await finishGoogle((await signInWithPopup(auth, provider)).user);
    } catch (error) {
      const code = String(error?.code || error?.message || "");
      if (error && /popup-blocked|operation-not-supported|cancelled-redirect|redirect/i.test(code)) {
        try { await finishGoogle((await signInWithPopup(auth, provider)).user); }
        catch (fallbackError) { message(friendlyError(fallbackError), "error"); }
      } else message(friendlyError(error), "error");
    } finally { $("googleBtn").disabled = false; }
  });

  $("resetBtn").addEventListener("click", async () => {
    const email = $("email").value.trim();
    if (!email) return message("Enter your email address first.", "error");
    try {
      await sendPasswordResetEmail(auth, email);
      message("Password reset link sent. Check your inbox.", "success");
    } catch (error) { message(friendlyError(error), "error"); }
  });
}