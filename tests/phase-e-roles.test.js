import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normalizeClassCode, isValidRole, buildStudentLink, parseStudentLink, summarizeClassProgress, ROLES } from "../src/core/class-linking.js";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("validates and normalizes class codes", () => {
  assert.equal(normalizeClassCode(" hifz-2027 "), "HIFZ-2027");
  assert.equal(normalizeClassCode("ab"), null);
  assert.equal(normalizeClassCode(""), null);
  assert.equal(normalizeClassCode(null), null);
});

test("validates roles", () => {
  assert.equal(isValidRole(ROLES.STUDENT), true);
  assert.equal(isValidRole(ROLES.TEACHER), true);
  assert.equal(isValidRole("admin"), false);
});

test("builds and parses student links safely", () => {
  const link = buildStudentLink("teacher-uid-1", "hifz-2027");
  assert.equal(link, "teacher-uid-1:HIFZ-2027");
  assert.deepEqual(parseStudentLink(link), { teacherUid: "teacher-uid-1", classCode: "HIFZ-2027" });
  assert.equal(buildStudentLink("", "HIFZ-2027"), null);
  assert.equal(parseStudentLink("no-colon"), null);
  assert.equal(parseStudentLink("uid:!!"), null);
});

test("summarizes class progress safely", () => {
  const result = summarizeClassProgress([{ words: 10, mistakes: 1, forgot: 0 }, null, { words: 5, mistakes: 0, forgot: 1 }]);
  assert.deepEqual(result, { sessions: 3, words: 15, mistakes: 1, forgot: 1 });
  assert.deepEqual(summarizeClassProgress(undefined), { sessions: 0, words: 0, mistakes: 0, forgot: 0 });
});

test("teacher and student dashboard pages exist and are wired", async () => {
  const teacherHtml = await read("preview/teacher.html");
  const studentHtml = await read("preview/student.html");
  assert.ok(teacherHtml.includes("teacher.js"));
  assert.ok(studentHtml.includes("student.js"));
  assert.ok((await read("preview/teacher.js")).includes("role !== \"teacher\""));
  assert.ok((await read("preview/student.js")).includes("parseStudentLink"));
});

test("firestore rules allow teacher read of linked students but block role escalation", async () => {
  const rules = await read("firestore.rules");
  assert.ok(rules.includes("resource.data.teacherUid == request.auth.uid"));
  assert.ok(rules.includes("request.resource.data.role == resource.data.role"));
  assert.ok(rules.includes("request.auth.token.email_verified == true"));
  assert.ok(rules.includes("allow read, write: if false;"));
});
