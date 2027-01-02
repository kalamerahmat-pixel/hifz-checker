import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("student dashboard exposes an explicit signed-in sync action", async () => {
  const html = await read("preview/student.html");
  const js = await read("preview/student.js");
  assert.match(html, /id="syncBtn"/);
  assert.match(js, /syncBtn"\)\.addEventListener\("click",syncProgress\)/);
  assert.match(js, /canSync\(currentUser\)/);
  assert.match(js, /users", currentUser\.uid, "progress", row\.date/);
});

test("teacher dashboard reads linked students' progress and displays totals", async () => {
  const html = await read("preview/teacher.html");
  const js = await read("preview/teacher.js");
  assert.match(html, /id="classSummary"/);
  assert.match(js, /where\("teacherUid", "==", currentUser\.uid\)/);
  assert.match(js, /collection\(db, "users", student\.id, "progress"\)/);
  assert.match(js, /totals\.mistakes/);
});

test("student sync failure preserves local progress and reports failure", async () => {
  const js = await read("preview/student.js");
  assert.match(js, /Sync failed\. Your local progress remains on this device\./);
});
