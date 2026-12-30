/**
 * Session report analytics.
 * Counts only recorded report events; it does not infer correct-word totals.
 */
export function summarizeSessionReport(entries = []) {
  const rows = Array.isArray(entries) ? entries : [];
  const ayahs = new Set();
  const surahs = new Map();
  const types = { Mistake: 0, Forgot: 0, Skipped: 0, Other: 0 };

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    if (row.su != null && row.ay != null) ayahs.add(`${row.su}:${row.ay}`);
    const type = Object.hasOwn(types, row.type) && row.type !== 'Other' ? row.type : 'Other';
    types[type] += 1;
    if (row.su != null) {
      const key = String(row.su);
      surahs.set(key, (surahs.get(key) || 0) + 1);
    }
  }

  return {
    totalEvents: Object.values(types).reduce((sum, value) => sum + value, 0),
    uniqueAyahs: ayahs.size,
    types,
    surahs: [...surahs.entries()]
      .map(([surah, events]) => ({ surah, events }))
      .sort((a, b) => Number(a.surah) - Number(b.surah))
  };
}
