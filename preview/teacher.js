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
  const profile = await getDoc(doc(db, "users", user.uid));
  if (!profile.exists() || profile.data().role !== "teacher") {
    $("status").textContent = "This account is not a teacher account.";
    return;
  }
  $("status").textContent = "Signed in as teacher.";
  await loadStudents();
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
  const snap = await getDocs(query(collection(db, "users"), where("teacherUid", "==", currentUser.uid)));
  const list = $("students");
  list.replaceChildren();
  if (snap.empty) { const li = document.createElement("li"); li.textContent = "No students linked yet."; list.append(li); return; }
  snap.forEach(d => { const li = document.createElement("li"); li.textContent = d.data().displayName || d.id; list.append(li); });
}
