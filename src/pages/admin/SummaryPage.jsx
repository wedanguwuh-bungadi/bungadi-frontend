import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Clock, PackageX, Wallet, Wifi } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSalesSummary, subscribe } from '../../lib/api';
import { useMenu, useOrders, useSettings } from '../../lib/hooks';
import { dayKey, shiftDay } from '../../utils/dailyReport';
import { formatDate, formatRupiah } from '../../utils/format';
import { ACTIVE_STATUSES, ORDER_LATE_MINUTES, isPaid } from '../../utils/order';
import { deltaPct } from '../../utils/salesSummary';
import { ColumnChart, RankedBars } from '../../components/charts';
import { DateRange, Loading, PageHeader, Segmented, cx, panel } from '../../components/ui';

const PERIODS = [
  { days: 1, label: 'Hari ini' },
  { days: 7, label: '7 hari' },
  { days: 14, label: '14 hari' },
  { days: 30, label: '30 hari' },
  { days: 'custom', label: 'Pilih tanggal' },
];

function Delta({ value, before }) {
  const pct = deltaPct(value, before);
  if (pct === null) return <span className="text-[12.5px] text-kopi-500">Belum ada pembanding</span>;
  const Icon = pct < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <span
      className={cx(
        'inline-flex items-center gap-0.5 text-[13px] font-semibold tabular-nums',
        pct < 0 ? 'text-[#b42318]' : pct > 0 ? 'text-[#166534]' : 'text-kopi-600',
      )}
    >
      {pct !== 0 && <Icon strokeWidth={1.75} className="size-4" aria-hidden="true" />}
      {pct === 0 ? 'Sama' : `${pct > 0 ? '+' : ''}${pct}%`}
    </span>
  );
}

// Hal yang perlu tindakan pemilik sekarang; tidak tampil bila semuanya beres
function Attention() {
  const { data: orders } = useOrders();
  const { data: menu } = useMenu();
  const { data: settings } = useSettings();
  const [now] = useState(Date.now);
  if (!orders || !menu || !settings) return null;

  const today = dayKey(now);
  const unpaid = orders.filter((o) => o.status !== 'dibatalkan' && !isPaid(o) && dayKey(o.createdAt) === today);
  const late = orders.filter(
    (o) => ACTIVE_STATUSES.includes(o.status) && now - new Date(o.createdAt).getTime() >= ORDER_LATE_MINUTES * 60000,
  );
  const soldOut = menu.filter((m) => !m.available);

  const items = [
    unpaid.length && {
      icon: Wallet,
      title: `${unpaid.length} pesanan belum lunas`,
      note: formatRupiah(unpaid.reduce((n, o) => n + o.total, 0)),
      to: '/admin/transaksi',
      state: { filter: 'belum' },
    },
    late.length && {
      icon: Clock,
      title: `${late.length} pesanan terlambat`,
      note: `Lebih dari ${ORDER_LATE_MINUTES} menit`,
      to: '/admin/transaksi',
    },
    soldOut.length && {
      icon: PackageX,
      title: `${soldOut.length} menu habis`,
      note: soldOut.map((m) => m.name).join(', '),
      to: '/admin/menu',
      state: { cat: 'habis' },
    },
    !settings.wifiName && { icon: Wifi, title: 'WiFi tamu belum diisi', note: 'Tampil di kartu meja dan struk', to: '/admin/meja' },
  ].filter(Boolean);
  if (items.length === 0) return null;

  return (
    <section aria-label="Perlu dicek" className="mt-5 flex flex-col gap-2 md:flex-row md:flex-wrap">
      {items.map(({ icon: Icon, title, note, to, state }) => (
        <Link
          key={title}
          to={to}
          state={state}
          className="group flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-[12px] bg-[#fdf4e7] px-4 py-2.5 transition-colors hover:bg-[#fbead0] md:basis-[220px]"
        >
          <Icon strokeWidth={1.75} className="size-5 shrink-0 text-[#9a4b0b]" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-semibold text-kopi-950">{title}</span>
            <span className="block truncate text-[12.5px] text-kopi-700">{note}</span>
          </span>
          <ChevronRight strokeWidth={1.75} className="size-4 shrink-0 text-kopi-500 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      ))}
    </section>
  );
}

export default function SummaryPage() {
  const today = dayKey(new Date());
  const [period, setPeriod] = useState(7);
  const [range, setRange] = useState([shiftDay(today, -6), today]);
  const custom = period === 'custom';
  const days = custom ? Math.round((Date.parse(range[1]) - Date.parse(range[0])) / 86400000) + 1 : period;
  const untilKey = custom ? range[1] : today;
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let active = true;
    // Periode yang berakhir sebelum hari ini dihitung sampai akhir hari itu (WIB)
    const until = untilKey === dayKey(new Date()) ? new Date() : new Date(`${untilKey}T23:59:59+07:00`);
    const load = () => getSalesSummary(days, until).then((s) => active && setSummary(s));
    load();
    const unsub = subscribe((e) => e.type === 'orders' && load());
    return () => {
      active = false;
      unsub();
    };
  }, [days, untilKey]);

  if (!summary) return <Loading text="Menghitung ringkasan penjualan…" />;

  const peakHour = summary.hourly.reduce(
    (best, h) => (h.orders > best.orders ? h : best),
    { hour: 16, orders: 0 },
  );

  const isToday = days === 1;
  const before = summary.previous;
  const stats = [
    { label: 'Pesanan', value: summary.orders, prev: before.orders, format: String },
    { label: 'Rata-rata per struk', value: summary.averageOrder, prev: before.averageOrder, format: formatRupiah },
  ];

  const hourlyChart = (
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
  );

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Ringkasan"
        subtitle={
          custom
            ? `${formatDate(`${range[0]}T12:00:00+07:00`)} sampai ${formatDate(`${range[1]}T12:00:00+07:00`)}, dibanding ${days} hari sebelumnya.`
            : `Dibanding ${isToday ? 'hari yang sama minggu lalu, sampai jam ini' : `${days} hari sebelumnya`}.`
        }
      >
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
          <Segmented
            label="Periode"
            className="min-w-0"
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((p) => ({ id: p.days, label: p.label }))}
          />
          {custom && <DateRange from={range[0]} to={range[1]} min={shiftDay(today, -365)} max={today} onChange={setRange} />}
        </div>
      </PageHeader>

      <Attention />

      {/* Pendapatan sebagai angka utama, grafiknya menjelaskan angka itu */}
      <section className={cx(panel, 'mt-4 grid lg:grid-cols-[260px_minmax(0,1fr)]')} aria-label="Penjualan">
        <div className="flex flex-col gap-5 border-b border-(--staff-line) p-5 lg:border-r lg:border-b-0">
          <div>
            <h2 className="text-[13px] font-medium text-kopi-600">Pendapatan lunas</h2>
            <p className="mt-1.5 text-[32px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-kopi-950">
              {formatRupiah(summary.revenue)}
            </p>
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-kopi-600">
              <Delta value={summary.revenue} before={before.revenue} />
              {before.revenue > 0 && <span className="tabular-nums">dari {formatRupiah(before.revenue)}</span>}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-4 lg:mt-auto lg:grid-cols-1">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-[12.5px] text-kopi-600">{s.label}</dt>
                <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-[18px] font-semibold tabular-nums text-kopi-950">{s.format(s.value)}</span>
                  <Delta value={s.value} before={s.prev} />
                </dd>
              </div>
            ))}
            <div>
              <dt className="text-[12.5px] text-kopi-600">Rombongan (6 item atau lebih)</dt>
              <dd className="mt-0.5 text-[18px] font-semibold tabular-nums text-kopi-950">{summary.groupOrders}</dd>
            </div>
          </dl>
        </div>
        <div className="min-w-0 p-5">
          <h2 className="mb-3 text-[15px] font-semibold text-kopi-950">{isToday ? 'Pesanan per jam' : 'Pendapatan per hari'}</h2>
          {isToday ? (
            hourlyChart
          ) : (
            <ColumnChart
              mode="trend"
              data={summary.daily.map((d) => ({
                label: formatDate(d.date),
                short: new Date(d.date).getDate(),
                value: d.revenue,
              }))}
              format={formatRupiah}
              labelEvery={Math.max(1, Math.ceil(days / 14))}
              caption="Pendapatan harian Wedang Uwuh Bu Ngadi"
            />
          )}
        </div>
      </section>

      {!isToday && (
        <section className={cx(panel, 'mt-4 grid gap-5 p-5 lg:grid-cols-[220px_minmax(0,1fr)]')}>
          <div>
            <h2 className="text-[15px] font-semibold text-kopi-950">Jam ramai</h2>
            <p className="mt-3 text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-kopi-950">
              {String(peakHour.hour).padStart(2, '0')}.00–{String(peakHour.hour + 1).padStart(2, '0')}.00
            </p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-kopi-600">
              {peakHour.orders} pesanan masuk di jam ini. Pastikan bahan dan tenaga siap sebelumnya.
            </p>
          </div>
          <div className="min-w-0">{hourlyChart}</div>
        </section>
      )}

      {/* Menu terlaris + Perkiraan laris minggu depan (slot Model AI Wajib Project Plan hal. 6) */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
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
            {summary.topItems.length === 0 && <p className="py-6 text-center text-[13px] text-kopi-600">Belum ada penjualan di periode ini.</p>}
          </div>
        </section>

        <section className={cx(panel, 'p-5')}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-kopi-950">
                Perkiraan laris minggu depan
              </h2>
              <p className="mt-1 text-xs text-kopi-600">Patokan belanja bahan. Masih contoh, model prediksi belum tersambung.</p>
            </div>
          </div>

          <ul className="mt-4 divide-y divide-(--staff-line)">
            {summary.forecast.map((f) => (
              <li key={f.menuId} className="flex items-center justify-between gap-3 py-3">
                <span className="font-medium text-kopi-900">{f.name}</span>
                <div className="flex items-center gap-2.5 text-sm">
                  <span className="font-semibold tabular-nums text-kopi-950">
                    sekitar {f.projectedPortions} porsi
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
