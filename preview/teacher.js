import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { normalizeClassCode, buildStudentLink } from "../src/core/class-linking.js";

const $ = id => document.getElementById(id);
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
let currentUser = null;
onAuthStateChanged(auth, async user => {
  currentUser = user;
  if (!user) { $("status").textContent = "Please sign in as a teacher."; return; }
  try {
    const profile = await getDoc(doc(db, "users", user.uid));
    if (!profile.exists() || profile.data().role !== "teacher") { $("status").textContent = "This account is not a teacher account."; return; }
    $("status").textContent = "Signed in as teacher.";
    await loadClass();
    await loadStudents();
  } catch (error) { $("status").textContent = error?.message || "Could not load teacher profile."; }
});
$("createClass").addEventListener("click", async () => {
  if (!currentUser) return;
  const code = normalizeClassCode($("classCode").value);
  if (!code) { $("status").textContent = "Enter a valid class code (4-24 letters/numbers)."; return; }
  try {
    await setDoc(doc(db, "classes", currentUser.uid), { code, updatedAt: serverTimestamp() }, { merge: true });
    $("status").textContent = "Class code saved.";
    await loadClass();
    await loadStudents();
  } catch (error) { $("status").textContent = error?.message || "Could not save class code."; }
});
async function loadClass() {
  if (!currentUser) return;
  const snap = await getDoc(doc(db, "classes", currentUser.uid));
  if (!snap.exists()) { $("shareLink").value = ""; return; }
  const link = buildStudentLink(currentUser.uid, snap.data().code);
  $("shareLink").value = link || "";
}
$("copyLink").addEventListener("click", async () => {
  if (!$("shareLink").value) return;
  try { await navigator.clipboard.writeText($("shareLink").value); $("status").textContent = "Student link copied."; }
  catch { $("status").textContent = "Copy unavailable. Select and copy the link manually."; }
});
async function loadStudents() {
  if (!currentUser) return;
  const list = $("students"); list.textContent = "Loading students…";
  try {
    const snap = await getDocs(query(collection(db, "users"), where("teacherUid", "==", currentUser.uid)));
    list.replaceChildren();
    if (snap.empty) { const li = document.createElement("li"); li.textContent = "No students linked yet."; list.append(li); $("classSummary").textContent = "No student progress available."; return; }
    const totals = { sessions: 0, words: 0, mistakes: 0, forgot: 0 };
    for (const student of snap.docs) {
      const li = document.createElement("li"), heading = document.createElement("strong");
      heading.textContent = student.data().displayName || student.id; li.append(heading);
      const detail = document.createElement("p");
      try {
        const progress = await getDocs(collection(db, "users", student.id, "progress"));
        const row = { sessions: progress.size, words: 0, mistakes: 0, forgot: 0 };
        progress.forEach(d => { const v=d.data(); for (const k of ["words","mistakes","forgot"]) row[k] += Number.isFinite(v[k]) ? v[k] : 0; });
        for (const k of Object.keys(totals)) totals[k] += row[k];
        detail.textContent = `${row.sessions} sessions · ${row.words} words · ${row.mistakes} mistakes · ${row.forgot} forgotten`;
      } catch (error) { detail.textContent = "Progress unavailable: " + (error?.message || "permission or network error"); }
      li.append(detail); list.append(li);
    }
    $("classSummary").textContent = `Class totals: ${totals.sessions} sessions · ${totals.words} words · ${totals.mistakes} mistakes · ${totals.forgot} forgotten.`;
  } catch (error) { $("status").textContent = error?.message || "Could not load students."; }
}