/**
 * Pure helpers for the Google/Firebase authentication flow.
 * No Firebase imports: UI code passes results in, making the flow testable.
 */

export const AUTH_REDIRECT_TARGET = "../index.html";

/**
 * Decide what to do after getRedirectResult() resolves.
 * @param {{user?: object|null}|null|undefined} result
 * @returns {{action: "navigate"|"stay", user: object|null, reason: string}}
 */
export function planAfterRedirect(result) {
  const user = result && result.user ? result.user : null;
  if (!user) return { action: "stay", user: null, reason: "no-redirect-user" };
  if (user.isAnonymous === true) return { action: "stay", user: null, reason: "anonymous-user" };
  return { action: "navigate", user, reason: "redirect-user" };
}

/** Provider config: always show the account chooser so users can switch accounts. */
export function googleProviderParameters() {
  return { prompt: "select_account" };
}

const ERROR_MESSAGES = {
  "auth/popup-blocked": "Your browser blocked the Google popup. Allow popups for this site and try again.",
  "auth/popup-closed-by-user": "Google sign-in was cancelled before finishing.",
  "auth/cancelled-popup-request": "Another Google sign-in window is already open.",
  "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication. Add it under Authentication → Settings → Authorized domains.",
  "auth/operation-not-allowed": "Google sign-in is not enabled for this Firebase project. Enable it under Authentication → Sign-in method.",
  "auth/account-exists-with-different-credential": "An account already exists with this email using another sign-in method. Use that method instead.",
  "auth/network-request-failed": "Network error while contacting Google. Check your internet connection and try again.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/user-disabled": "This account has been disabled by an administrator.",
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/user-not-found": "No account found for this email.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/email-already-in-use": "An account already exists with this email.",
  "auth/weak-password": "Use a stronger password (at least 8 characters)."
};

export function mapAuthError(error) {
  const code = String(error?.code || "");
  if (ERROR_MESSAGES[code]) return { code: code || "unknown", message: ERROR_MESSAGES[code] };
  // Errors thrown by our own profile code carry a plain message without a code.
  if (code === "permission-denied") return { code, message: "Your profile could not be saved because Firestore rules denied access. Make sure the Firestore security rules are deployed for this project." };
  if (error?.message && !code) return { code: "app", message: String(error.message) };
  return { code: code || "unknown", message: "Sign-in failed. Check your connection and try again." };
}

/**
 * Build a readable diagnostic line for the redirect / sign-in path so failures
 * are never silent. Never includes tokens or secrets.
 */
export function describeAuthDiagnostic(step, detail = {}) {
  const parts = ["step=" + step];
  for (const key of Object.keys(detail)) {
    const value = detail[key];
    if (value === undefined || value === null || value === "") continue;
    parts.push(key + "=" + String(value).slice(0, 120));
  }
  return parts.join(" | ");
}

/**
 * Decide the outcome after a redirect result resolves.
 * - "navigate": signed-in user with profile ok
 * - "error": show a message
 * - "stay": no pending redirect
 */
export function resolveRedirectOutcome(result, error) {
  if (error) return { action: "error", code: String(error?.code || "redirect-error"), message: mapAuthError(error).message };
  const plan = planAfterRedirect(result);
  if (plan.action === "navigate") return { action: "navigate", user: plan.user };
  return { action: "stay", reason: plan.reason };
}
