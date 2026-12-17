import { useMemo, useRef, useState } from 'react';
import { Download, Plus, Printer, Settings2, Trash2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { addTable, deleteTable } from '../../lib/api';
import { useOrders, useTables } from '../../lib/hooks';
import { ACTIVE_STATUSES } from '../../utils/order';
import {
  ConfirmSheet,
  Loading,
  PageHeader,
  StatusBadge,
  btn,
  cx,
  iconBtn,
  input,
  panel,
} from '../../components/ui';

function TableQrCard({ table, baseUrl, activeOrder, onDelete, onPrintOne }) {
  const canvasWrap = useRef(null);
  const url = `${baseUrl.replace(/\/$/, '')}/meja/${table.code}`;

  const downloadPng = () => {
    const canvas = canvasWrap.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `qr-${table.code.toLowerCase()}-bu-ngadi.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <article className={cx(panel, 'flex flex-col p-3')}>
      <div className="flex items-start justify-between gap-2 px-1 pt-1">
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold text-kopi-950">{table.name}</h2>
          <p className="text-[12px] tabular-nums text-kopi-500">{table.code}</p>
        </div>
        {activeOrder ? (
          <StatusBadge status={activeOrder.status} />
        ) : (
          <span className="rounded-full bg-(--staff-track) px-2.5 py-1 text-[12px] font-medium text-kopi-600">Kosong</span>
        )}
      </div>

      <div ref={canvasWrap} className="mt-3 flex flex-col items-center rounded-[10px] bg-(--staff-track)/60 px-3 py-4">
        <div className="rounded-[8px] bg-white p-2.5 shadow-[0_1px_2px_rgb(21_17_13/0.06)]">
          <QRCodeCanvas value={url} size={124} fgColor="#15110d" bgColor="#ffffff" level="M" />
        </div>
        <p className="mt-2.5 max-w-full truncate text-[11px] text-kopi-500">{url.replace(/^https?:\/\//, '')}</p>
      </div>

      <div className="no-print mt-3 flex items-center gap-1">
        <button type="button" onClick={downloadPng} className={cx(btn, 'min-h-[44px] flex-1 bg-(--staff-track) px-2 text-[13px] text-kopi-800 hover:bg-kopi-100')}>
          <Download strokeWidth={1.75} className="size-4 shrink-0" aria-hidden="true" />
          Unduh
        </button>
        <button
          type="button"
          onClick={() => onPrintOne(table)}
          className={cx(btn, 'min-h-[44px] flex-1 bg-(--staff-track) px-2 text-[13px] text-kopi-800 hover:bg-kopi-100')}
          aria-label={`Cetak QR ${table.name}`}
        >
          <Printer strokeWidth={1.75} className="size-4 shrink-0" aria-hidden="true" />
          Cetak
        </button>
        <button
          type="button"
          onClick={() => onDelete(table)}
          className={cx(iconBtn, 'hover:bg-[#fdf1f0] hover:text-[#b42318]')}
          aria-label={`Hapus ${table.name}`}
        >
          <Trash2 strokeWidth={1.75} className="size-4" />
        </button>
      </div>
    </article>
  );
}

export default function TablesPage() {
  const { data: tables, loading } = useTables();
  const { data: orders } = useOrders();
  const [baseUrl, setBaseUrl] = useState(() => window.location.origin);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [printSingle, setPrintSingle] = useState(null);

  const activeByTable = useMemo(() => {
    const map = new Map();
    for (const o of orders ?? []) {
      if (ACTIVE_STATUSES.includes(o.status) && !map.has(o.tableCode)) {
        map.set(o.tableCode, o);
      }
    }
    return map;
  }, [orders]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addTable(newName);
      setNewName('');
    } finally {
      setSaving(false);
    }
  };

  const printAll = () => {
    setPrintSingle(null);
    setTimeout(() => window.print(), 80);
  };

  const printOne = (table) => {
    setPrintSingle(table);
    setTimeout(() => {
      window.print();
      setPrintSingle(null);
    }, 80);
  };

  if (loading) return <Loading text="Memuat daftar meja & QR…" />;

  const toPrint = printSingle ? [printSingle] : tables ?? [];

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="no-print">
        <PageHeader title="Meja & QR" subtitle={`${tables?.length ?? 0} meja. Tempel kartu QR di tiap meja.`}>
          <button type="button" onClick={printAll} className={cx(btn, 'bg-kopi-950 text-white hover:bg-kopi-800')}>
            <Printer strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Cetak semua QR
          </button>
        </PageHeader>
      </div>

      <section className={cx(panel, 'no-print mt-6 flex flex-col gap-3 p-3 lg:flex-row lg:items-start lg:justify-between')}>
        <form onSubmit={handleAdd} className="flex flex-1 gap-2 lg:max-w-md">
          <label htmlFor="new-table-name" className="sr-only">
            Nama meja baru
          </label>
          <input
            id="new-table-name"
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama meja baru (mis. Meja 13, teras barat)"
            className={cx(input, 'min-h-[44px] bg-white')}
          />
          <button type="submit" disabled={saving} className={cx(btn, 'min-h-[44px] shrink-0 bg-kopi-950 px-4 text-white hover:bg-kopi-800')}>
            <Plus strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Tambah
          </button>
        </form>

        <details className="rounded-[8px] px-1 lg:max-w-sm">
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[8px] px-2 text-[13px] font-semibold text-kopi-700 hover:bg-kopi-50 hover:text-kopi-950">
            <Settings2 strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Alamat tautan QR
          </summary>
          <div className="mt-2 space-y-2 px-2 pb-2">
            <label htmlFor="qr-base-url" className="block text-xs font-medium text-kopi-700">
              Domain website yang ditanam di kode QR
            </label>
            <input
              id="qr-base-url"
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className={cx(input, 'min-h-[44px] bg-white text-xs')}
            />
            <p className="text-xs leading-relaxed text-kopi-600">
              Ganti dengan domain resmi kedai sebelum mencetak kartu QR permanen.
            </p>
          </div>
        </details>
      </section>

      {/* Grid meja — 2 kolom di 1024px (ada sidebar 248px), 3 kolom mulai 1280px agar tidak meluber */}
      <div className="no-print mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {(tables ?? []).map((t) => (
          <TableQrCard
            key={t.code}
            table={t}
            baseUrl={baseUrl}
            activeOrder={activeByTable.get(t.code)}
            onDelete={setDeleteTarget}
            onPrintOne={printOne}
          />
        ))}
      </div>

      {/* Lembar cetak QR rapi */}
      <div className="print-area hidden print:grid print:grid-cols-3 print:gap-6 print:p-6">
        {toPrint.map((t) => {
          const url = `${baseUrl.replace(/\/$/, '')}/meja/${t.code}`;
          return (
            <div key={t.code} className="flex flex-col items-center rounded-xl border border-black p-5 text-center text-black">
              <p className="font-display text-lg font-bold">Wedang Uwuh Bu Ngadi</p>
              <p className="mt-0.5 text-xs">Scan untuk lihat menu & pesan dari meja</p>
              <div className="my-3">
                <QRCodeCanvas value={url} size={150} fgColor="#000000" bgColor="#ffffff" level="M" />
              </div>
              <p className="text-base font-bold">{t.name}</p>
              <p className="text-xs">Kode meja: {t.code}</p>
            </div>
          );
        })}
      </div>

      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteTable(deleteTarget.code)}
        title={`Hapus ${deleteTarget?.name ?? ''}?`}
        description="QR meja ini tidak lagi berlaku setelah dihapus. Kamu bisa membuat meja baru kapan saja."
        confirmLabel="Ya, hapus meja"
        danger
      />
    </div>
  );
}
