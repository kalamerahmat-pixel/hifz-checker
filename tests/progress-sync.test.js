import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { sanitizeSessionRow, buildProgressPayload, mergeRemoteProgress, canSync } from "../src/core/progress-sync.js";

const read = name => readFile(new URL("../" + name, import.meta.url), "utf8");

test("sanitizes session rows and rejects malformed ones", () => {
  assert.deepEqual(sanitizeSessionRow({ date: "2027-01-02", words: 10, mistakes: 1, forgot: 0 }), { date: "2027-01-02", words: 10, mistakes: 1, forgot: 0 });
  assert.equal(sanitizeSessionRow({ date: "bad", words: 1 }), null);
  assert.equal(sanitizeSessionRow(null), null);
  assert.deepEqual(sanitizeSessionRow({ date: "2027-01-02", words: -5 }), { date: "2027-01-02", words: 0, mistakes: 0, forgot: 0 });
});

test("builds a sorted payload from localStorage history arrays", () => {
  const payload = buildProgressPayload({ "2027-01-02": [10, 1, 0], "2027-01-01": [5, 0, 1], bad: [1, 2, 3] });
  assert.deepEqual(payload.sessions, [
    { date: "2027-01-01", words: 5, mistakes: 0, forgot: 1 },
    { date: "2027-01-02", words: 10, mistakes: 1, forgot: 0 }
  ]);
});

test("merges remote and local keeping the larger session per date", () => {
  const merged = mergeRemoteProgress({ "2027-01-01": [5, 0, 1] }, [{ date: "2027-01-01", words: 8, mistakes: 2, forgot: 0 }, { date: "2027-01-02", words: 3, mistakes: 0, forgot: 0 }]);
  assert.deepEqual(merged.map(r => [r.date, r.words]), [["2027-01-01", 8], ["2027-01-02", 3]]);
});

test("only syncs when a user uid exists (guest mode never syncs)", () => {
  assert.equal(canSync(null), false);
  assert.equal(canSync({}), false);
  assert.equal(canSync({ uid: "abc" }), true);
});

test("firestore rules allow owner-only progress and keep default deny", async () => {
  const rules = await read("firestore.rules");
  assert.ok(rules.includes("match /users/{uid}/progress/{day}"));
  assert.ok(rules.includes("request.auth.uid == uid"));
  assert.ok(rules.includes("allow read, write: if false;"));
});

test("student dashboard wires cloud sync behind sign-in only", async () => {
  const student = await read("preview/student.js");
  assert.ok(student.includes("progress-sync.js"));
  assert.ok(student.includes("canSync"));
});
