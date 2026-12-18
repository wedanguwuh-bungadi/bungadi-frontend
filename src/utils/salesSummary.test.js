import test from 'node:test';
import assert from 'node:assert/strict';
import { deltaPct, summarizeSales } from './salesSummary.js';

const now = new Date('2026-12-18T12:00:00Z'); // 19.00 WIB
const row = (createdAt, total, over) => ({
  createdAt, total, status: 'selesai', paymentStatus: 'lunas',
  items: [{ menuId: 'm', name: 'Mendoan', qty: 1, price: total }], ...over,
});
const rows = [
  row('2026-12-18T05:00:00Z', 10000),
  row('2026-12-18T06:00:00Z', 5000, { paymentStatus: 'belum_bayar' }),
  row('2026-12-18T06:00:00Z', 70000, { status: 'dibatalkan' }),
  row('2026-12-17T13:00:00Z', 90000), // semalam: dalam 24 jam, tapi bukan hari ini
  row('2026-12-11T05:00:00Z', 20000),
  row('2026-12-11T13:00:00Z', 40000), // minggu lalu setelah jam 19.00, tidak ikut dibandingkan
];

test('hari ini memakai tanggal kalender dan hanya yang lunas', () => {
  const s = summarizeSales(rows, 1, now);
  assert.equal(s.revenue, 10000);
  assert.equal(s.orders, 2);
  assert.equal(s.hourly.find((h) => h.hour === 12).orders, 1);
  assert.equal(s.previous.revenue, 20000);
});

test('7 hari dibanding 7 hari sebelumnya', () => {
  const s = summarizeSales(rows, 7, now);
  assert.equal(s.revenue, 100000);
  assert.equal(s.daily.length, 7);
  assert.equal(s.previous.revenue, 20000);
});

test('deltaPct', () => {
  assert.equal(deltaPct(150, 100), 50);
  assert.equal(deltaPct(5, 0), null);
});
