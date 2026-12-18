import { dayKey, shiftDay } from './dailyReport.js';

const DAY_MS = 86400000;
const hourWib = (at) => new Date(new Date(at).getTime() + 7 * 3600000).getUTCHours();

// Pendapatan hanya yang lunas, sama seperti halaman Transaksi
const totals = (rows) => ({
  revenue: rows.reduce((n, r) => n + (r.paymentStatus === 'lunas' ? r.total : 0), 0),
  orders: rows.length,
  averageOrder: rows.length ? Math.round(rows.reduce((n, r) => n + r.total, 0) / rows.length) : 0,
});

// Periode memakai tanggal kalender WIB. Pembanding berhenti di jam yang sama supaya adil:
// hari ini vs hari yang sama minggu lalu, N hari vs N hari sebelumnya.
export function summarizeSales(allRows, days, now = new Date()) {
  const rows = allRows.filter((r) => r.status !== 'dibatalkan');
  const today = dayKey(now);
  const shift = days === 1 ? 7 : days;
  const between = (from, to, until) =>
    rows.filter((r) => {
      const key = dayKey(r.createdAt);
      return key >= from && key <= to && new Date(r.createdAt).getTime() <= until;
    });

  const current = between(shiftDay(today, 1 - days), today, now.getTime());
  const previous = between(shiftDay(today, 1 - days - shift), shiftDay(today, -shift), now.getTime() - shift * DAY_MS);

  const byItem = new Map();
  for (const r of current) {
    for (const it of r.items) {
      const prev = byItem.get(it.menuId) ?? { menuId: it.menuId, name: it.name, qty: 0, revenue: 0 };
      prev.qty += it.qty;
      prev.revenue += it.qty * it.price;
      byItem.set(it.menuId, prev);
    }
  }

  return {
    ...totals(current),
    previous: totals(previous),
    groupOrders: current.filter((r) => r.items.reduce((n, it) => n + it.qty, 0) >= 6).length,
    daily: Array.from({ length: days }, (_, i) => {
      const day = shiftDay(today, 1 - days + i);
      return { date: `${day}T12:00:00+07:00`, revenue: totals(current.filter((r) => dayKey(r.createdAt) === day)).revenue };
    }),
    hourly: Array.from({ length: 13 }, (_, i) => ({
      hour: i + 9,
      orders: current.filter((r) => hourWib(r.createdAt) === i + 9).length,
    })),
    topItems: [...byItem.values()].sort((a, b) => b.qty - a.qty),
  };
}

// null bila tidak ada pembanding
export const deltaPct = (value, before) => (before ? Math.round(((value - before) / before) * 100) : null);
