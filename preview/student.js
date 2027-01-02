import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, doc, updateDoc, serverTimestamp, writeBatch } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { parseStudentLink } from "../src/core/class-linking.js";
import { buildProgressPayload, canSync } from "../src/core/progress-sync.js";
const $=id=>document.getElementById(id), app=initializeApp(firebaseConfig), auth=getAuth(app), db=getFirestore(app);
let currentUser=null;
onAuthStateChanged(auth,user=>{currentUser=user;$("status").textContent=user?"Signed in. Paste the joining link from your teacher.":"Sign in first (guest mode still works on the recitation page).";$("syncBtn").disabled=!user;});
$("linkBtn").addEventListener("click",async()=>{
 if(!currentUser){$("status").textContent="Sign in first.";return;}
 const parsed=parseStudentLink($("teacherLink").value);
 if(!parsed){$("status").textContent="Invalid teacher link.";return;}
 try{
  await updateDoc(doc(db,"users",currentUser.uid),{teacherUid:parsed.teacherUid,classCode:parsed.classCode,updatedAt:serverTimestamp()});
  $("status").textContent="Teacher link verified and saved.";
 }catch(error){$("status").textContent=error?.code==="permission-denied"?"Class code or teacher link is invalid. Ask your teacher for the current link.":(error?.message||"Could not link to teacher.");}
});
$("syncBtn").addEventListener("click",syncProgress);
async function syncProgress(){
 if(!canSync(currentUser)){$("status").textContent="Sign in before syncing.";return;}
 $("syncBtn").disabled=true;$("progress").textContent="Syncing…";
 try{
  const history=(()=>{try{return JSON.parse(localStorage.getItem("days"))||{};}catch{return {};}})();
  const payload=buildProgressPayload(history);
  if(!payload.sessions.length){$("progress").textContent="No local sessions to sync yet.";return;}
  const batch=writeBatch(db);
  for(const row of payload.sessions)batch.set(doc(db,"users",currentUser.uid,"progress",row.date),{words:row.words,mistakes:row.mistakes,forgot:row.forgot,updatedAt:serverTimestamp()});
  await batch.commit();$("progress").textContent=`Synced ${payload.sessions.length} session(s). Your linked teacher can review them.`;$("status").textContent="Progress sync complete.";
 }catch(error){$("progress").textContent="Sync failed. Your local progress remains on this device.";$("status").textContent=error?.message||"Could not sync progress.";}
 finally{$("syncBtn").disabled=!currentUser;}
}