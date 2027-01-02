import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, updateDoc, serverTimestamp, writeBatch } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { parseStudentLink } from "../src/core/class-linking.js";
import { buildProgressPayload, canSync } from "../src/core/progress-sync.js";

const $ = id => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let currentUser = null;

onAuthStateChanged(auth, user => {
  currentUser = user;
  $("status").textContent = user ? "Signed in. Enter your teacher link." : "Sign in first (guest mode works on the recitation page).";
});

$("linkBtn").addEventListener("click", async () => {
  if (!currentUser) { $("status").textContent = "Sign in first."; return; }
  const parsed = parseStudentLink($("teacherLink").value);
  if (!parsed) { $("status").textContent = "Invalid teacher link."; return; }
  try {
    await updateDoc(doc(db, "users", currentUser.uid), { teacherUid: parsed.teacherUid, updatedAt: serverTimestamp() });
    $("status").textContent = "Linked to teacher " + parsed.teacherUid + ".";
  } catch (error) { $("status").textContent = error?.message || "Could not link."; }
});

// Cloud sync is opt-in: guests never reach this code path.
async function syncProgress() {
  if (!canSync(currentUser)) return;
  const history = (() => { try { return JSON.parse(localStorage.getItem("days")) || {}; } catch { return {}; } })();
  const payload = buildProgressPayload(history);
  const batch = writeBatch(db);
  for (const row of payload.sessions) {
    batch.set(doc(db, "users", currentUser.uid, "progress", row.date), { words: row.words, mistakes: row.mistakes, forgot: row.forgot, updatedAt: serverTimestamp() });
  }
  await batch.commit();
  $("progress").textContent = "Synced " + payload.sessions.length + " session(s).";
}
