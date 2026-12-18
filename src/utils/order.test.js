import test from 'node:test';
import assert from 'node:assert/strict';
import { elapsedLabel, groupPortionNotes } from './order.js';

const t0 = '2026-01-01T10:00:00Z';
const base = new Date(t0).getTime();
test('elapsedLabel format menit:detik', () => assert.deepEqual(elapsedLabel(t0, base + 65000), { text: '1:05', late: false, warn: false }));
test('elapsedLabel hijau di 29 menit', () => assert.equal(elapsedLabel(t0, base + 29 * 60000).warn, false));
test('elapsedLabel oranye di 30 menit', () => assert.equal(elapsedLabel(t0, base + 30 * 60000).warn, true));
test('elapsedLabel merah di 45 menit', () => assert.deepEqual(elapsedLabel(t0, base + 45 * 60000), { text: '45:00', late: true, warn: false }));

test('elapsedLabel memakai jam setelah 60 menit', () => {
  assert.equal(elapsedLabel(t0, base + 3599000).text, '59:59');
  assert.equal(elapsedLabel(t0, base + 3600000).text, '1 jam 0 mnt');
  assert.equal(elapsedLabel(t0, base + (1227 * 60 + 36) * 1000).text, '20 jam 27 mnt');
});

test('groupPortionNotes: porsi bercatatan sama digabung, tanpa catatan di depan', () => {
  assert.deepEqual(groupPortionNotes(3, ['tanpa es', '', ' ']), [{ qty: 2, note: '' }, { qty: 1, note: 'tanpa es' }]);
  assert.deepEqual(groupPortionNotes(2, ['gula dikit', 'gula dikit', 'sisa dari qty lama']), [{ qty: 2, note: 'gula dikit' }]);
  assert.deepEqual(groupPortionNotes(2), [{ qty: 2, note: '' }]);
});
