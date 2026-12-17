import { useEffect, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { getSalesSummary, subscribe } from '../../lib/api';
import { formatDate, formatRupiah } from '../../utils/format';
import { ColumnChart, RankedBars } from '../../components/charts';
import { Loading, PageHeader, Segmented, cx, panel } from '../../components/ui';

const PERIODS = [
  { days: 1, label: 'Hari ini' },
  { days: 7, label: '7 hari' },
  { days: 14, label: '14 hari' },
  { days: 30, label: '30 hari' },
];

export default function SummaryPage() {
  const [days, setDays] = useState(14);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let active = true;
    const load = () => getSalesSummary(days).then((s) => active && setSummary(s));
    load();
    const unsub = subscribe((e) => e.type === 'orders' && load());
    return () => {
      active = false;
      unsub();
    };
  }, [days]);

  if (!summary) return <Loading text="Menghitung ringkasan penjualan…" />;

  const peakHour = summary.hourly.reduce(
    (best, h) => (h.orders > best.orders ? h : best),
    { hour: 16, orders: 0 },
  );

  const kpis = [
    { label: 'Pendapatan', value: formatRupiah(summary.revenue) },
    { label: 'Pesanan', value: `${summary.orders}` },
    { label: 'Rata-rata per struk', value: formatRupiah(summary.averageOrder) },
    { label: 'Rombongan (≥ 6 item)', value: `${summary.groupOrders}` },
  ];

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader title="Ringkasan" subtitle={days === 1 ? 'Penjualan hari ini' : `Penjualan ${days} hari terakhir`}>
        <Segmented
          label="Periode"
          value={days}
          onChange={setDays}
          options={PERIODS.map((p) => ({ id: p.days, label: p.label }))}
        />
      </PageHeader>

      <section aria-label="Ringkasan angka" className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={cx(panel, 'px-4 py-4 sm:px-5')}>
            <p className="text-[12.5px] font-medium text-kopi-600">{k.label}</p>
            <p className="mt-1.5 text-[22px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-kopi-950 sm:text-[26px]">
              {k.value}
            </p>
          </div>
        ))}
      </section>

      {/* Grafik penjualan & jam ramai */}
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className={cx(panel, 'p-5')}>
          <h2 className="text-[15px] font-semibold text-kopi-950">
            Penjualan {days === 1 ? 'hari ini' : `${days} hari terakhir`}
          </h2>
          <p className="mt-1 text-xs text-kopi-600">
            Hijau naik, merah turun dari hari sebelumnya.
          </p>
          <div className="mt-5">
            <ColumnChart
              mode="trend"
              data={summary.daily.map((d) => ({
                label: formatDate(d.date),
                short: new Date(d.date).getDate(),
                value: d.revenue,
              }))}
              format={formatRupiah}
              labelEvery={days > 14 ? 3 : 1}
              caption="Pendapatan harian Wedang Uwuh Bu Ngadi"
            />
          </div>
        </section>

        <section className={cx(panel, 'p-5')}>
          <h2 className="text-[15px] font-semibold text-kopi-950">Pola jam ramai</h2>
          <p className="mt-1 text-xs text-kopi-600">
            Paling ramai pukul{' '}
            <strong className="font-semibold text-kopi-900">
              {String(peakHour.hour).padStart(2, '0')}.00–{String(peakHour.hour + 1).padStart(2, '0')}.00
            </strong>{' '}
            · {peakHour.orders} pesanan
          </p>
          <div className="mt-5">
            <ColumnChart
              mode="load"
              data={summary.hourly.map((h) => ({
                label: `Pukul ${String(h.hour).padStart(2, '0')}.00`,
                short: `${String(h.hour).padStart(2, '0')}`,
                value: h.orders,
              }))}
              format={(v) => `${v} pesanan`}
              labelEvery={2}
              caption="Jumlah pesanan per jam"
            />
          </div>
        </section>
      </div>

      {/* Menu terlaris + Perkiraan laris minggu depan (slot Model AI Wajib Project Plan hal. 6) */}
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className={cx(panel, 'p-5')}>
          <h2 className="text-[15px] font-semibold text-kopi-950">Menu terlaris</h2>
          <div className="mt-5">
            <RankedBars
              data={summary.topItems.slice(0, 6).map((item) => ({
                label: item.name,
                value: item.qty,
              }))}
              format={(v) => `${v} terjual`}
            />
          </div>
        </section>

        <section className={cx(panel, 'p-5')}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-kopi-950">
                Perkiraan laris minggu depan
              </h2>
              <p className="mt-1 text-xs text-kopi-600">Patokan belanja bahan.</p>
            </div>
            <span className="shrink-0 text-xs font-medium text-kopi-600">dari model prediksi</span>
          </div>

          <ul className="mt-4 divide-y divide-(--staff-line)">
            {summary.forecast.map((f) => (
              <li key={f.menuId} className="flex items-center justify-between gap-3 py-3">
                <span className="font-medium text-kopi-900">{f.name}</span>
                <div className="flex items-center gap-2.5 text-sm">
                  <span className="font-semibold tabular-nums text-kopi-950">
                    sekitar {f.projectedPortions} porsi
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#edf7f0] px-2 py-0.5 text-xs font-semibold tabular-nums text-[#166534]">
                    <TrendingUp strokeWidth={1.75} className="size-3" aria-hidden="true" />+{f.deltaPct}%
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-4 rounded-[8px] bg-(--staff-track) px-3.5 py-2.5 text-xs leading-relaxed text-kopi-700">
            Siapkan lebih banyak secang, jahe bakar, dan tempe mendoan untuk lonjakan akhir pekan pukul 15.00–18.00.
          </p>
        </section>
      </div>
    </div>
  );
}
