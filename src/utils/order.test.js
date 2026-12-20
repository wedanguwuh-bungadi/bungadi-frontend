import test from 'node:test';
import assert from 'node:assert/strict';
import { cancelIfUnpaid, elapsedLabel, groupPortionNotes, kitchenSince, nextPaidAt } from './order.js';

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

test('nextPaidAt: pelunasan terakhir dipakai, kecuali pesanan sudah diracik', () => {
  const a = '2026-12-18T03:00:00.000Z';
  const b = '2026-12-18T03:20:00.000Z';
  const order = (status, paymentStatus, paidAt) => ({ status, paymentStatus, paidAt });
  assert.equal(nextPaidAt(order('diterima', 'belum_bayar', null), 'lunas', a), a);
  assert.equal(nextPaidAt(order('diterima', 'lunas', a), 'lunas', b), a);
  assert.equal(nextPaidAt(order('diterima', 'belum_bayar', a), 'lunas', b), b);
  assert.equal(nextPaidAt(order('diproses', 'belum_bayar', a), 'lunas', b), a);
  assert.equal(kitchenSince({ createdAt: a }), a);
  assert.equal(kitchenSince({ createdAt: a, paidAt: b }), b);
});

test('cancelIfUnpaid: batal tepat 1 jam, hanya yang belum pernah dibayar', () => {
  const order = { status: 'diterima', paymentStatus: 'belum_bayar', paidAt: null, createdAt: t0, statusHistory: [] };
  const statusAt = (change, menit) => cancelIfUnpaid({ ...order, ...change }, base + menit * 60000).status;
  assert.equal(statusAt({}, 59), 'diterima');
  assert.equal(statusAt({}, 60), 'dibatalkan');
  assert.equal(statusAt({ paymentStatus: 'lunas', paidAt: t0 }, 90), 'diterima');
  assert.equal(statusAt({ paymentStatus: 'menunggu_verifikasi' }, 90), 'diterima');
  assert.equal(statusAt({ paidAt: t0 }, 90), 'diterima');
  assert.equal(statusAt({ status: 'diproses' }, 90), 'diproses');
});
