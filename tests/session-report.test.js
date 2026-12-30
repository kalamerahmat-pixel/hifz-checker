import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeSessionReport } from '../src/core/session-report.js';

test('summarizes report events and unique ayahs', () => {
  const result = summarizeSessionReport([
    { su: 2, ay: 10, type: 'Mistake' },
    { su: 2, ay: 10, type: 'Forgot' },
    { su: 3, ay: 4, type: 'Skipped' }
  ]);
  assert.equal(result.totalEvents, 3);
  assert.equal(result.uniqueAyahs, 2);
  assert.deepEqual(result.types, { Mistake: 1, Forgot: 1, Skipped: 1, Other: 0 });
  assert.deepEqual(result.surahs, [{ surah: '2', events: 2 }, { surah: '3', events: 1 }]);
});

test('handles empty, malformed and unknown entries safely', () => {
  const result = summarizeSessionReport([null, {}, { su: 1, ay: 2, type: 'Unclassified' }]);
  assert.equal(result.totalEvents, 1);
  assert.equal(result.uniqueAyahs, 1);
  assert.equal(result.types.Other, 1);
  assert.deepEqual(summarizeSessionReport(), {
    totalEvents: 0, uniqueAyahs: 0,
    types: { Mistake: 0, Forgot: 0, Skipped: 0, Other: 0 },
    surahs: []
  });
});

test('does not claim correct-word totals', () => {
  const result = summarizeSessionReport([{ su: 1, ay: 1, type: 'Mistake' }]);
  assert.equal(Object.hasOwn(result, 'correctWords'), false);
});
