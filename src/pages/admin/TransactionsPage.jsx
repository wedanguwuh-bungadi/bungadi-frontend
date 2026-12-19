import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Banknote, ChevronLeft, ChevronRight, Download, QrCode } from 'lucide-react';
import { useOrders } from '../../lib/hooks';
import { HISTORY_DAYS, generateSalesHistory } from '../../data/salesSample';
import { formatRupiah } from '../../utils/format';
import { dailyReport, dayKey, filterRows, historyToRows, shiftDay, toCsv } from '../../utils/dailyReport';
import { DateRange, Loading, PageHeader, PaymentBadge, Segmented, StatusBadge, btn, cx, iconBtn, panel } from '../../components/ui';

const longDate = (day) =>
  new Date(`${day}T12:00:00+07:00`).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  });

const timeWib = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });

const itemSummary = (items) => items.map((it) => `${it.qty}× ${it.name}${it.choice ? ` ${it.choice.toLowerCase()}` : ''}`).join(', ');

function downloadCsv(list, name) {
  // BOM supaya Excel membaca huruf UTF-8 dengan benar
  const url = URL.createObjectURL(new Blob(['﻿', toCsv(list)], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `transaksi-${name}.csv` });
  a.click();
  URL.revokeObjectURL(url);
}

function Method({ method }) {
  const qris = method === 'qris';
  const Icon = qris ? QrCode : Banknote;
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-kopi-700">
      <Icon strokeWidth={1.75} className="size-4 text-kopi-500" aria-hidden="true" />
      {qris ? 'QRIS' : 'Di kasir'}
    </span>
  );
}

function Row({ r, withDate }) {
  const cancelled = r.status === 'dibatalkan';
  const who = r.orderType === 'bungkus' ? 'Bungkus' : r.tableName;
  return (
    <li className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 px-4 py-3.5 sm:px-5 lg:grid-cols-[96px_minmax(0,1fr)_minmax(0,1.5fr)_150px_104px] lg:items-center lg:gap-y-0">
      <p className="text-[13px] tabular-nums text-kopi-600 lg:order-none">
        {withDate && <span className="mr-1.5">{shortDate(r.createdAt)}</span>}
        {timeWib(r.createdAt)}
        <span className="ml-2 font-semibold text-kopi-950 lg:hidden">{r.code ?? 'Contoh'}</span>
      </p>
      <p className={cx('text-right text-[15px] font-semibold tabular-nums text-kopi-950 lg:order-last', cancelled && 'text-kopi-500 line-through')}>
        {formatRupiah(r.total)}
      </p>

      <div className="col-span-2 min-w-0 lg:col-span-1">
        <p className="hidden text-[14px] font-semibold text-kopi-950 lg:block">
          {r.code ?? <span className="font-medium text-kopi-500">Contoh</span>}
        </p>
        {(r.customerName || who) && (
          <p className="truncate text-[13px] text-kopi-700">
            {r.customerName && <span className="font-medium text-kopi-900">{r.customerName}</span>}
            {r.customerName && who && ', '}
            {who}
          </p>
        )}
      </div>

      <p className="col-span-2 line-clamp-2 text-[13px] leading-snug text-kopi-700 lg:col-span-1" title={itemSummary(r.items)}>
        {itemSummary(r.items)}
      </p>

      <div className="col-span-2 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 lg:col-span-1 lg:mt-0 lg:flex-col lg:items-start">
        <Method method={r.paymentMethod} />
        {cancelled ? <StatusBadge status="dibatalkan" /> : <PaymentBadge status={r.paymentStatus} />}
      </div>
    </li>
  );
}

export default function TransactionsPage() {
  const { data: orders, loading } = useOrders();
  const today = dayKey(new Date());
  const [[from, to], setRange] = useState([today, today]);
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  // Panah menggeser seluruh rentang sepanjang jumlah harinya
  const shiftRange = (dir) => {
    const end = shiftDay(to, dir * span) > today ? today : shiftDay(to, dir * span);
    setRange([shiftDay(end, 1 - span), end]);
  };
  const [filter, setFilter] = useState(useLocation().state?.filter ?? 'semua');

  // Riwayat contoh hanya untuk mode demo; dengan backend, semua transaksi asli dari server
  const history = useMemo(() => (import.meta.env.VITE_API_URL ? [] : historyToRows(generateSalesHistory())), []);
  const report = useMemo(() => dailyReport([...(orders ?? []), ...history], from, to), [orders, history, from, to]);
  const rows = filterRows(report.list, filter);
  const minDay = shiftDay(today, import.meta.env.VITE_API_URL ? -365 : -HISTORY_DAYS);
  const hasSample = report.list.some((r) => r.sample);

  if (loading) return <Loading text="Memuat transaksi…" />;

  const kpis = [
    {
      label: 'Pendapatan lunas',
      value: formatRupiah(report.revenue),
      note: `Di kasir ${formatRupiah(report.kasir)}, QRIS ${formatRupiah(report.qris)}`,
    },
    { label: 'Struk', value: `${report.receipts}`, note: report.receipts ? `Rata-rata ${formatRupiah(Math.round((report.revenue + report.unpaid.total) / report.receipts))}` : 'Belum ada struk' },
    {
      label: 'Belum lunas',
      value: formatRupiah(report.unpaid.total),
      note: report.unpaid.count ? `${report.unpaid.count} struk perlu ditagih` : 'Semua sudah dibayar',
      alert: report.unpaid.count > 0,
    },
    {
      label: 'Dibatalkan',
      value: `${report.cancelled.count}`,
      note: report.cancelled.count ? `Senilai ${formatRupiah(report.cancelled.total)}` : 'Tidak ada',
    },
  ];

  const filters = [
    { id: 'semua', label: 'Semua', count: report.list.length },
    { id: 'kasir', label: 'Di kasir' },
    { id: 'qris', label: 'QRIS' },
    { id: 'belum', label: 'Belum lunas', count: report.unpaid.count || undefined },
  ];

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader title="Transaksi" subtitle={`${from === to ? longDate(from) : `${longDate(from)} sampai ${longDate(to)}`}, jam WIB`}>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="flex w-full min-w-0 items-center rounded-[10px] bg-(--staff-track) p-[3px] sm:w-auto">
            <button
              type="button"
              className={iconBtn}
              onClick={() => shiftRange(-1)}
              disabled={from <= minDay}
              aria-label="Periode sebelumnya"
            >
              <ChevronLeft strokeWidth={1.75} className="size-5" />
            </button>
            <DateRange from={from} to={to} min={minDay} max={today} onChange={setRange} />
            <button
              type="button"
              className={iconBtn}
              onClick={() => shiftRange(1)}
              disabled={to >= today}
              aria-label="Periode berikutnya"
            >
              <ChevronRight strokeWidth={1.75} className="size-5" />
            </button>
          </div>
          {(from !== today || to !== today) && (
            <button type="button" onClick={() => setRange([today, today])} className="min-h-[44px] rounded-[8px] px-3 text-[14px] font-semibold text-kopi-700 hover:bg-kopi-100">
              Hari ini
            </button>
          )}
          <button
            type="button"
            onClick={() => downloadCsv(rows, from === to ? from : `${from}_${to}`)}
            disabled={rows.length === 0}
            className={cx(btn, 'min-h-[44px] bg-kopi-950 px-4 text-white hover:bg-kopi-800')}
          >
            <Download strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Unduh CSV
          </button>
        </div>
      </PageHeader>

      <section aria-label="Rekap periode" className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className={cx(panel, 'px-4 py-4 sm:px-5')}>
            <p className="text-[12.5px] font-medium text-kopi-600">{k.label}</p>
            <p
              className={cx(
                'mt-1.5 text-[20px] font-semibold leading-none tracking-[-0.02em] tabular-nums sm:text-[26px]',
                k.alert ? 'text-[#b42318]' : 'text-kopi-950',
              )}
            >
              {k.value}
            </p>
            <p className="mt-2 text-[12.5px] leading-snug text-kopi-600">{k.note}</p>
          </div>
        ))}
      </section>

      <section aria-label="Daftar transaksi" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented label="Saring transaksi" value={filter} onChange={setFilter} options={filters} className="max-w-full overflow-x-auto" />
          {hasSample && (
            <p className="text-[12.5px] text-kopi-600">Periode ini memakai riwayat contoh, belum dari kasir asli.</p>
          )}
        </div>

        <div className={cx(panel, 'mt-3 overflow-hidden')}>
          <div className="hidden grid-cols-[96px_minmax(0,1fr)_minmax(0,1.5fr)_150px_104px] gap-x-4 bg-(--staff-track)/60 px-5 py-2.5 text-[12.5px] font-medium text-kopi-600 lg:grid">
            <span>Jam</span>
            <span>Struk</span>
            <span>Pesanan</span>
            <span>Bayar</span>
            <span className="text-right">Total</span>
          </div>
          {rows.length === 0 ? (
            <p className="px-5 py-12 text-center text-[14px] text-kopi-600">
              {report.list.length === 0 ? 'Belum ada transaksi di periode ini.' : 'Tidak ada transaksi yang cocok dengan saringan ini.'}
            </p>
          ) : (
            <ul className="divide-y divide-(--staff-line)">
              {rows.map((r) => (
                <Row key={r.id} r={r} withDate={span > 1} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
