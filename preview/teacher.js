import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { normalizeClassCode } from "../src/core/class-linking.js";

const $ = id => document.getElementById(id);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let currentUser = null;

onAuthStateChanged(auth, async user => {
  currentUser = user;
  if (!user) { $("status").textContent = "Please sign in as a teacher."; return; }
  try {
    const profile = await getDoc(doc(db, "users", user.uid));
    if (!profile.exists() || profile.data().role !== "teacher") {
      $("status").textContent = "This account is not a teacher account.";
      return;
    }
    $("status").textContent = "Signed in as teacher.";
    await loadStudents();
  } catch (error) { $("status").textContent = error?.message || "Could not load teacher profile."; }
});

$("createClass").addEventListener("click", async () => {
  if (!currentUser) return;
  const code = normalizeClassCode($("classCode").value);
  if (!code) { $("status").textContent = "Enter a valid class code (4-24 letters/numbers)."; return; }
  try {
    await setDoc(doc(db, "classes", currentUser.uid), { code, updatedAt: serverTimestamp() }, { merge: true });
    $("status").textContent = "Class code saved: " + code;
    await loadStudents();
  } catch (error) { $("status").textContent = error?.message || "Could not save class code."; }
});

async function loadStudents() {
  if (!currentUser) return;
  $("students").textContent = "Loading students…";
  try {
    const snap = await getDocs(query(collection(db, "users"), where("teacherUid", "==", currentUser.uid)));
    const list = $("students");
    list.replaceChildren();
    if (snap.empty) { const li = document.createElement("li"); li.textContent = "No students linked yet."; list.append(li); $("classSummary").textContent = "No student progress available."; return; }
    let classTotals = { sessions: 0, words: 0, mistakes: 0, forgot: 0 };
    for (const student of snap.docs) {
      const data = student.data();
      const item = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = data.displayName || student.id;
      item.append(heading);
      const progressList = document.createElement("ul");
      try {
        const progressSnap = await getDocs(collection(db, "users", student.id, "progress"));
        const totals = { sessions: progressSnap.size, words: 0, mistakes: 0, forgot: 0 };
        progressSnap.forEach(session => {
          const row = session.data();
          for (const key of ["words", "mistakes", "forgot"]) totals[key] += Number.isFinite(row[key]) ? row[key] : 0;
        });
        for (const key of Object.keys(classTotals)) classTotals[key] += totals[key];
        const detail = document.createElement("li");
        detail.textContent = `${totals.sessions} sessions · ${totals.words} words · ${totals.mistakes} mistakes · ${totals.forgot} forgotten`;
        progressList.append(detail);
      } catch (error) {
        const detail = document.createElement("li");
        detail.textContent = "Progress unavailable: " + (error?.message || "permission or network error");
        progressList.append(detail);
      }
      item.append(progressList);
      list.append(item);
    }
    $("classSummary").textContent = `Class totals: ${classTotals.sessions} sessions · ${classTotals.words} words · ${classTotals.mistakes} mistakes · ${classTotals.forgot} forgotten.`;
  } catch (error) { $("status").textContent = error?.message || "Could not load students."; }
}
