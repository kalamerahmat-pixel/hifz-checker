import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function ensureStudentProfile(app, user) {
  if (!user?.uid || !user.email) throw new Error("A signed-in account with an email is required.");
  const firestore = getFirestore(app);
  const profileRef = doc(firestore, "users", user.uid);
  const snapshot = await getDoc(profileRef);
  if (snapshot.exists()) {
    const profile = snapshot.data();
    if (profile.role !== "student" && profile.role !== "teacher") throw new Error("This account has an unsupported role. Contact the administrator.");
    return profile;
  }
  if (!user.emailVerified) throw new Error("Verify your email before creating your student profile.");
  const profile = {
    displayName: user.displayName || user.email.split("@")[0],
    email: user.email,
    photoURL: user.photoURL || null,
    role: "student",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  await setDoc(profileRef, profile);
  return profile;
}
