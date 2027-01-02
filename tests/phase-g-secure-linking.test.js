import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildStudentLink, parseStudentLink } from "../src/core/class-linking.js";

test("teacher joining link round-trips teacher UID and normalized class code", () => {
  const link = buildStudentLink("teacher-uid-123", "hifz-2027");
  assert.equal(link, "teacher-uid-123:HIFZ-2027");
  assert.deepEqual(parseStudentLink(link), { teacherUid: "teacher-uid-123", classCode: "HIFZ-2027" });
});

test("student linking writes both teacher UID and class code for rule verification", async () => {
  const js = await readFile(new URL("../preview/student.js", import.meta.url), "utf8");
  assert.match(js, /teacherUid:parsed\.teacherUid,classCode:parsed\.classCode/);
});

test("Firestore rules require the supplied code to match the teacher-owned class", async () => {
  const rules = await readFile(new URL("../firestore.rules", import.meta.url), "utf8");
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/classes\/\$\(request\.resource\.data\.teacherUid\)\)/);
  assert.match(rules, /get\(\/databases\/\$\(database\)\/documents\/classes\/\$\(request\.resource\.data\.teacherUid\)\)\.data\.code == request\.resource\.data\.classCode/);
});
