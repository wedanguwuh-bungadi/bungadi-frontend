import test from 'node:test';
import assert from 'node:assert/strict';
import { sunsetWib } from './sunset.js';

const toMin = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));

test('sunsetWib di Patuk masuk akal sepanjang tahun', () => {
  // Desember sekitar 17.45–17.55 WIB, Juni sekitar 17.20–17.30 WIB (kisaran umum untuk Yogyakarta)
  const dec = toMin(sunsetWib(new Date('2026-12-17T05:00:00Z')));
  const jun = toMin(sunsetWib(new Date('2026-06-15T05:00:00Z')));
  assert.ok(dec >= 17 * 60 + 40 && dec <= 17 * 60 + 58, `Desember ${dec}`);
  assert.ok(jun >= 17 * 60 + 15 && jun <= 17 * 60 + 32, `Juni ${jun}`);
});

test('sunsetWib memakai tanggal WIB, bukan UTC', () => {
  // 18 Des 00.30 WIB = 17 Des 17.30 UTC: harus dihitung sebagai 18 Desember
  assert.equal(sunsetWib(new Date('2026-12-17T17:30:00Z')), sunsetWib(new Date('2026-12-18T05:00:00Z')));
});
