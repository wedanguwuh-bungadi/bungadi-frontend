const WIB_OFFSET_MS = 7 * 3600000;
const DAY_MS = 86400000;

// Tanggal kalender WIB ('2026-12-17'), supaya transaksi jam 00.30 WIB tidak masuk hari sebelumnya
export const dayKey = (at) => new Date(new Date(at).getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);

export const shiftDay = (key, delta) => new Date(Date.parse(key) + delta * DAY_MS).toISOString().slice(0, 10);

// Riwayat contoh (data/salesSample) tidak punya kode & metode bayar; ditandai `sample` agar tampil sebagai data contoh
export function historyToRows(history) {
  return history.map((s, i) => ({
    id: `contoh-${i}`,
    code: null,
    createdAt: s.at,
    orderType: null,
    tableName: null,
    customerName: '',
    items: s.items,
    total: s.total,
    status: 'selesai',
    paymentMethod: i % 3 === 0 ? 'qris' : 'kasir',
    paymentStatus: 'lunas',
    sample: true,
  }));
}

// Rekap satu hari atau rentang tanggal WIB (from..to, inklusif)
export function dailyReport(rows, from, to = from) {
  const list = rows
    .filter((r) => {
      const key = dayKey(r.createdAt);
      return key >= from && key <= to;
    }).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const sum = (arr) => arr.reduce((n, r) => n + r.total, 0);
  const cancelled = list.filter((r) => r.status === 'dibatalkan');
  const valid = list.filter((r) => r.status !== 'dibatalkan');
  const paid = valid.filter((r) => r.paymentStatus === 'lunas');
  const unpaid = valid.filter((r) => r.paymentStatus !== 'lunas');
  return {
    list,
    receipts: valid.length,
    revenue: sum(paid),
    kasir: sum(paid.filter((r) => r.paymentMethod !== 'qris')),
    qris: sum(paid.filter((r) => r.paymentMethod === 'qris')),
    unpaid: { count: unpaid.length, total: sum(unpaid) },
    cancelled: { count: cancelled.length, total: sum(cancelled) },
  };
}

export function filterRows(list, filter) {
  if (filter === 'kasir') return list.filter((r) => r.paymentMethod !== 'qris');
  if (filter === 'qris') return list.filter((r) => r.paymentMethod === 'qris');
  if (filter === 'belum') return list.filter((r) => r.status !== 'dibatalkan' && r.paymentStatus !== 'lunas');
  return list;
}

const cell = (v) => {
  const s = String(v ?? '');
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// CSV untuk dibuka di Excel/Sheets; jam ditulis dalam WIB
export function toCsv(list) {
  const head = ['Tanggal', 'Jam (WIB)', 'Kode', 'Meja', 'Nama', 'Item', 'Metode', 'Status bayar', 'Status pesanan', 'Total'];
  const lines = list.map((r) => [
    dayKey(r.createdAt),
    new Date(new Date(r.createdAt).getTime() + WIB_OFFSET_MS).toISOString().slice(11, 16),
    r.code ?? 'contoh',
    r.orderType === 'bungkus' ? 'Bungkus' : (r.tableName ?? ''),
    r.customerName,
    r.items.map((it) => `${it.qty}x ${it.name}${it.choice ? ` (${it.choice})` : ''}`).join('; '),
    r.paymentMethod === 'qris' ? 'QRIS' : 'Di kasir',
    r.paymentStatus,
    r.status,
    r.total,
  ]);
  return [head, ...lines].map((l) => l.map(cell).join(',')).join('\n');
}
