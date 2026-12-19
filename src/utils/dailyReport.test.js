import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyReport, dayKey, filterRows, shiftDay, toCsv } from './dailyReport.js';

const row = (over) => ({
  createdAt: '2026-12-17T05:00:00Z', items: [{ qty: 1, name: 'Mendoan', price: 8000 }], total: 8000,
  status: 'selesai', paymentMethod: 'kasir', paymentStatus: 'lunas', customerName: '', ...over,
});

test('dayKey memakai tanggal WIB', () => {
  assert.equal(dayKey('2026-12-16T17:30:00Z'), '2026-12-17');
  assert.equal(dayKey('2026-12-16T16:59:00Z'), '2026-12-16');
  assert.equal(shiftDay('2026-12-01', -1), '2026-11-30');
});

test('dailyReport memisah lunas, belum lunas, dan batal', () => {
  const r = dailyReport([
    row({ total: 20000 }),
    row({ total: 15000, paymentMethod: 'qris' }),
    row({ total: 9000, paymentStatus: 'belum_bayar' }),
    row({ total: 30000, status: 'dibatalkan', paymentStatus: 'belum_bayar' }),
    row({ total: 99000, createdAt: '2026-12-16T05:00:00Z' }),
  ], '2026-12-17');
  assert.equal(r.list.length, 4);
  assert.equal(r.receipts, 3);
  assert.equal(r.revenue, 35000);
  assert.deepEqual([r.kasir, r.qris], [20000, 15000]);
  assert.deepEqual(r.unpaid, { count: 1, total: 9000 });
  assert.deepEqual(r.cancelled, { count: 1, total: 30000 });
  assert.equal(filterRows(r.list, 'belum').length, 1);
});

test('dailyReport rentang tanggal inklusif', () => {
  const rows = [row({}), row({ createdAt: '2026-12-16T05:00:00Z' }), row({ createdAt: '2026-12-14T05:00:00Z' })];
  assert.equal(dailyReport(rows, '2026-12-16', '2026-12-17').list.length, 2);
});

test('toCsv meng-escape koma dan kutip', () => {
  const csv = toCsv([row({ code: 'A1', customerName: 'Budi, "Pak RT"' })]);
  assert.equal(csv.split('\n')[1], '2026-12-17,12:00,A1,,"Budi, ""Pak RT""",1x Mendoan,Di kasir,lunas,selesai,8000');
});
