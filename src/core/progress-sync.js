/**
 * Pure helpers for syncing local recitation progress to the cloud.
 * No network or Firestore calls here; the dashboard passes these payloads to
 * the Firestore SDK. Guest mode never calls these.
 */

export function sanitizeSessionRow(row) {
  if (!row || typeof row !== "object") return null;
  const words = Number.isFinite(row.words) ? Math.max(0, Math.trunc(row.words)) : 0;
  const mistakes = Number.isFinite(row.mistakes) ? Math.max(0, Math.trunc(row.mistakes)) : 0;
  const forgot = Number.isFinite(row.forgot) ? Math.max(0, Math.trunc(row.forgot)) : 0;
  const date = typeof row.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.date) ? row.date : null;
  if (!date) return null;
  return { date, words, mistakes, forgot };
}

export function buildProgressPayload(history) {
  const source = history && typeof history === "object" && !Array.isArray(history) ? history : {};
  const sessions = Object.entries(source)
    .map(([date, row]) => sanitizeSessionRow({ date, ...(Array.isArray(row) ? { words: row[0], mistakes: row[1], forgot: row[2] } : row) }))
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));
  return { sessions };
}

export function mergeRemoteProgress(localHistory, remoteSessions) {
  const local = buildProgressPayload(localHistory).sessions;
  const remote = Array.isArray(remoteSessions) ? remoteSessions.map(sanitizeSessionRow).filter(Boolean) : [];
  const byDate = new Map();
  for (const row of local) byDate.set(row.date, row);
  for (const row of remote) {
    const existing = byDate.get(row.date);
    if (!existing || row.words > existing.words) byDate.set(row.date, row);
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function canSync(user) {
  return Boolean(user && typeof user.uid === "string" && user.uid.length > 0);
}
