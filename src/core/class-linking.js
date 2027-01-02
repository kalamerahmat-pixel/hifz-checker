/**
 * Pure helpers for teacher/student class linking and role display.
 * No network or Firestore calls here: rules and dashboards use these values.
 */

export const ROLES = Object.freeze({ STUDENT: "student", TEACHER: "teacher" });

export function normalizeClassCode(value) {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  return code.length >= 4 && code.length <= 24 ? code : null;
}

export function isValidRole(role) {
  return role === ROLES.STUDENT || role === ROLES.TEACHER;
}

export function buildStudentLink(teacherUid, classCode) {
  if (typeof teacherUid !== "string" || !teacherUid.trim()) return null;
  const code = normalizeClassCode(classCode);
  if (!code) return null;
  return `${teacherUid.trim()}:${code}`;
}

export function parseStudentLink(link) {
  if (typeof link !== "string") return null;
  const index = link.indexOf(":");
  if (index < 1) return null;
  const teacherUid = link.slice(0, index).trim();
  const classCode = normalizeClassCode(link.slice(index + 1));
  if (!teacherUid || !classCode) return null;
  return { teacherUid, classCode };
}

export function summarizeClassProgress(sessions) {
  const rows = Array.isArray(sessions) ? sessions : [];
  let words = 0, mistakes = 0, forgot = 0;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    words += Number.isFinite(row.words) ? row.words : 0;
    mistakes += Number.isFinite(row.mistakes) ? row.mistakes : 0;
    forgot += Number.isFinite(row.forgot) ? row.forgot : 0;
  }
  return { sessions: rows.length, words, mistakes, forgot };
}
