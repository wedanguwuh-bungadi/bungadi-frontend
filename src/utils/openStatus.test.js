import test from 'node:test';
import assert from 'node:assert/strict';
import { openStatus } from './openStatus.js';

test('openStatus memakai jam WIB, bukan zona waktu browser', () => {
  assert.deepEqual(openStatus(new Date('2026-12-15T08:00:00Z')), { open: true, label: 'Buka sekarang, tutup 20.00' });
  assert.deepEqual(openStatus(new Date('2026-12-15T13:00:00Z')), { open: false, label: 'Tutup, buka lagi 10.00' });
});

test('openStatus di batas jam buka', () => {
  assert.equal(openStatus(new Date('2026-12-15T02:59:00Z')).open, false);
  assert.equal(openStatus(new Date('2026-12-15T03:00:00Z')).open, true);
  assert.equal(openStatus(new Date('2026-12-15T12:59:00Z')).open, true);
});
