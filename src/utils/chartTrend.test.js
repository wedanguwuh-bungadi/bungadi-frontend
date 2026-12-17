import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyTrend } from './chartTrend.js';

test('classifyTrend handles empty and single-point series', () => {
  assert.deepEqual(classifyTrend([]), []);
  assert.deepEqual(classifyTrend([50000]), [{ direction: 'flat', delta: 0, pct: null }]);
});

test('classifyTrend classifies up, down, and flat steps accurately', () => {
  assert.deepEqual(classifyTrend([100, 150, 120, 120]), [
    { direction: 'flat', delta: 0, pct: null },
    { direction: 'up', delta: 50, pct: 50 },
    { direction: 'down', delta: -30, pct: -20 },
    { direction: 'flat', delta: 0, pct: 0 },
  ]);
});

test('classifyTrend avoids division by zero when previous value is zero', () => {
  const res = classifyTrend([0, 40]);
  assert.deepEqual(res, [
    { direction: 'flat', delta: 0, pct: null },
    { direction: 'up', delta: 40, pct: null },
  ]);
});
