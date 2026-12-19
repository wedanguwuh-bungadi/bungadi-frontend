import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Pencil, Plus, Printer, Trash2, Wifi, X } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { addTable, deleteTable, renameTable, saveSettings } from '../../lib/api';
import { useOrders, useSettings, useTables } from '../../lib/hooks';
import { ACTIVE_STATUSES } from '../../utils/order';
import {
  ConfirmSheet,
  Loading,
  PageHeader,
  Sheet,
  StatusBadge,
  btn,
  cx,
  iconBtn,
  input,
  panel,
} from '../../components/ui';

// Satu meja di daftar: cukup nama dan keadaannya, QR dilihat di panel kanan
function TableTile({ table, activeOrder, selected, onSelect }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(table.code)}
      className={cx(
        'flex min-h-[76px] min-w-0 flex-col justify-between rounded-[10px] border p-3 text-left transition-colors',
        selected ? 'border-kopi-950 bg-white ring-1 ring-kopi-950' : 'border-(--staff-line) bg-white hover:border-kopi-400',
      )}
    >
      <span className="w-full truncate text-[14px] font-semibold text-kopi-950">{table.name}</span>
      <span className="flex w-full items-center justify-between gap-2 text-[12px] text-kopi-600">
        <span className="tabular-nums">{table.code}</span>
        {activeOrder ? <StatusBadge status={activeOrder.status} /> : 'Kosong'}
      </span>
    </button>
  );
}

const QR_PX = 600;

// Kartu unduhan sama dengan kartu cetak: nama meja, QR pesan, nama WiFi, dan sandi
function drawCard({ table, wifi, qr }) {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = wifi ? 1000 : 840;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#15110d';
  ctx.textAlign = 'center';
  const text = (value, y, size, weight) => {
    ctx.font = `${weight} ${size}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(value, 400, y, 720); // teks panjang dirapatkan, tidak terpotong
  };
  text(table.name, 120, 72, 700);
  ctx.drawImage(qr, (800 - QR_PX) / 2, 180, QR_PX, QR_PX);
  if (wifi) {
    text(`WiFi: ${wifi.name}`, 860, 42, 600);
    text(wifi.password ? `Sandi: ${wifi.password}` : 'Tanpa sandi', 924, 42, 600);
  }
  return canvas;
}

function TableDetail({ table, baseUrl, wifi, autoEdit, activeOrder, onDelete, onPrintOne }) {
  const qrWrap = useRef(null); // QR ukuran besar untuk gambar unduhan
  const [editing, setEditing] = useState(autoEdit);
  const [name, setName] = useState(table.name);
  const [error, setError] = useState('');

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim() === table.name) return setEditing(false);
    try {
      await renameTable(table.code, name);
      setEditing(false);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };
  const url = `${baseUrl.replace(/\/$/, '')}/meja/${table.code}`;

  const downloadPng = async () => {
    const qr = qrWrap.current.querySelector('canvas');
    await Promise.all([600, 700].map((w) => document.fonts.load(`${w} 40px "Plus Jakarta Sans"`)));
    const link = document.createElement('a');
    link.download = `qr-${table.code.toLowerCase()}-bu-ngadi.png`;
    link.href = drawCard({ table, wifi, qr }).toDataURL('image/png');
    link.click();
  };

  return (
    <article className={cx(panel, 'flex flex-col p-4')} aria-label={`Kartu QR ${table.name}`}>
      <div className="flex items-start justify-between gap-2 px-1 pt-1">
        {editing ? (
          <form onSubmit={saveName} className="flex min-w-0 flex-1 items-center gap-1">
            <label htmlFor={`rename-${table.code}`} className="sr-only">Nama {table.code}</label>
            <input
              id={`rename-${table.code}`}
              autoFocus
              onFocus={(e) => e.target.select()}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && (setName(table.name), setEditing(false))}
              className={cx(input, 'min-h-[40px] bg-white text-[14px]')}
            />
            <button type="submit" className={cx(iconBtn, 'shrink-0 text-[#166534] hover:bg-[#edf7f0]')} aria-label="Simpan nama meja">
              <Check strokeWidth={1.75} className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setName(table.name);
                setEditing(false);
              }}
              className={cx(iconBtn, 'shrink-0')}
              aria-label="Batal ubah nama"
            >
              <X strokeWidth={1.75} className="size-4" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="group min-w-0 rounded-[6px] text-left"
            aria-label={`Ubah nama ${table.name}`}
          >
            <span className="flex items-center gap-1.5">
              <span className="truncate text-[15px] font-semibold text-kopi-950">{table.name}</span>
              <Pencil strokeWidth={1.75} className="size-3.5 shrink-0 text-kopi-400 group-hover:text-kopi-950" aria-hidden="true" />
            </span>
            <span className="block text-[12px] tabular-nums text-kopi-500">{table.code}</span>
          </button>
        )}
        {activeOrder ? (
          <span className="shrink-0 text-right text-[12px] text-kopi-600">
            <StatusBadge status={activeOrder.status} />
            <span className="mt-1 block tabular-nums">{activeOrder.code}</span>
          </span>
        ) : (
          <span className="rounded-full bg-(--staff-track) px-2.5 py-1 text-[12px] font-medium text-kopi-600">Kosong</span>
        )}
      </div>

      {error && <p role="alert" className="px-1 pt-1 text-[12px] text-[#b42318]">{error}</p>}

      <div className="mt-3 flex flex-col items-center rounded-[10px] bg-(--staff-track)/60 px-3 py-4">
        <div className="rounded-[8px] bg-white p-2.5 shadow-[0_1px_2px_rgb(21_17_13/0.06)]">
          <QRCodeCanvas value={url} size={184} fgColor="#15110d" bgColor="#ffffff" level="M" />
        </div>
        {wifi && (
          <div className="mt-2.5 w-full border-t border-dashed border-kopi-300 pt-2.5 text-center">
            <p className="flex items-center justify-center gap-1.5 text-[13px] font-semibold text-kopi-950">
              <Wifi strokeWidth={1.75} className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{wifi.name}</span>
            </p>
            <p className="mt-0.5 truncate text-[12px] text-kopi-600">
              {wifi.password ? (
                <>
                  Sandi: <span className="font-semibold text-kopi-900">{wifi.password}</span>
                </>
              ) : (
                'Tanpa sandi'
              )}
            </p>
          </div>
        )}
      </div>

      <div ref={qrWrap} hidden>
        <QRCodeCanvas value={url} size={QR_PX} level="M" />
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
  const { data: settings } = useSettings();
  const [form, setForm] = useState({ wifiName: '', wifiPassword: '' });
  const [wifiOpen, setWifiOpen] = useState(false);
  const [selectedCode, setSelectedCode] = useState(null);
  const detailRef = useRef(null);
  const [newCode, setNewCode] = useState(null); // meja yang baru ditambah → langsung mode ubah nama
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    if (settings) setForm({ wifiName: settings.wifiName, wifiPassword: settings.wifiPassword });
  }, [settings]);
  // QR memakai domain tempat admin dibuka, jadi otomatis benar setelah website online
  const baseUrl = window.location.origin;
  // Satu WiFi untuk semua meja: semua kartu ikut isian form secara langsung
  const wifi = form.wifiName.trim() ? { name: form.wifiName.trim(), password: form.wifiPassword.trim() } : null;

  const closeWifi = () => {
    if (settings) setForm({ wifiName: settings.wifiName, wifiPassword: settings.wifiPassword });
    setWifiOpen(false);
  };

  const handleSaveWifi = async (e) => {
    e.preventDefault();
    await saveSettings({ wifiName: form.wifiName.trim(), wifiPassword: form.wifiPassword.trim() });
    setWifiOpen(false);
  };

  const select = (code) => {
    setSelectedCode(code);
    setNewCode(null);
    // Di HP panel kartu ada di atas daftar
    if (!window.matchMedia('(min-width: 1024px)').matches) detailRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAdd = async () => {
    setAdding(true);
    try {
      const table = await addTable();
      select(table.code);
      setNewCode(table.code);
    } finally {
      setAdding(false);
    }
  };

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

  const selected = tables?.find((t) => t.code === selectedCode) ?? tables?.[0];
  const occupied = (tables ?? []).filter((t) => activeByTable.has(t.code)).length;
  const toPrint = printSingle ? [printSingle] : tables ?? [];

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="no-print">
        <PageHeader title="Meja & QR" subtitle={`${tables?.length ?? 0} meja, ${occupied} sedang dipakai. Pilih meja untuk melihat kartu QR-nya.`}>
          <button
            type="button"
            onClick={() => setWifiOpen(true)}
            className={cx(iconBtn, 'relative size-[48px] border border-kopi-200 bg-white')}
            aria-label={wifi ? `WiFi tamu: ${wifi.name}` : 'Atur WiFi tamu'}
            title="WiFi tamu"
          >
            <Wifi strokeWidth={1.75} className="size-[18px]" />
            {!wifi && <span className="absolute top-2 right-2 size-2 rounded-full bg-[#f97316]" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className={cx(btn, 'border border-kopi-200 bg-white text-kopi-900 hover:bg-kopi-50')}
          >
            <Plus strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Tambah meja
          </button>
          <button type="button" onClick={printAll} className={cx(btn, 'bg-kopi-950 text-white hover:bg-kopi-800')}>
            <Printer strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Cetak semua QR
          </button>
        </PageHeader>
      </div>

      <div className="no-print mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Daftar meja" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {(tables ?? []).map((t) => (
            <TableTile
              key={t.code}
              table={t}
              activeOrder={activeByTable.get(t.code)}
              selected={t.code === selected?.code}
              onSelect={select}
            />
          ))}
          {tables?.length === 0 && <p className="col-span-full py-12 text-center text-[14px] text-kopi-600">Belum ada meja. Klik Tambah meja untuk mulai.</p>}
        </section>
        <div ref={detailRef} className="order-first scroll-mt-4 lg:sticky lg:top-6 lg:order-none">
          {selected && (
            <TableDetail
              key={selected.code}
              table={selected}
              baseUrl={baseUrl}
              wifi={wifi}
              autoEdit={selected.code === newCode}
              activeOrder={activeByTable.get(selected.code)}
              onDelete={setDeleteTarget}
              onPrintOne={printOne}
            />
          )}
        </div>
      </div>

      {/* Lembar cetak QR rapi */}
      <div className="print-area hidden print:grid print:grid-cols-3 print:gap-6 print:p-6">
        {toPrint.map((t) => {
          const url = `${baseUrl.replace(/\/$/, '')}/meja/${t.code}`;
          return (
            <div key={t.code} className="break-inside-avoid rounded-xl border border-black p-4 text-center text-black">
              <p className="text-xl font-bold">{t.name}</p>
              <div className="my-3 flex justify-center">
                <QRCodeCanvas value={url} size={150} fgColor="#000000" bgColor="#ffffff" level="M" />
              </div>
              {wifi && (
                <>
                  <p className="text-sm font-semibold">WiFi: {wifi.name}</p>
                  <p className="text-sm font-semibold">{wifi.password ? `Sandi: ${wifi.password}` : 'Tanpa sandi'}</p>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* WiFi sama untuk semua meja: kartu di belakang ikut berubah sambil diketik */}
      <Sheet
        open={wifiOpen}
        onClose={closeWifi}
        title="WiFi tamu"
        subtitle="Tampil di bawah QR semua meja dan di struk."
      >
        <form id="wifi-form" onSubmit={handleSaveWifi} className="space-y-3">
          <div>
            <label htmlFor="wifi-name" className="block text-xs font-semibold text-kopi-800">Nama WiFi</label>
            <input
              id="wifi-name"
              autoFocus
              value={form.wifiName}
              onChange={(e) => setForm((f) => ({ ...f, wifiName: e.target.value }))}
              placeholder="BuNgadi-Free"
              className={cx(input, 'mt-1 bg-white')}
            />
          </div>
          <div>
            <label htmlFor="wifi-pass" className="block text-xs font-semibold text-kopi-800">Kata sandi</label>
            <input
              id="wifi-pass"
              value={form.wifiPassword}
              onChange={(e) => setForm((f) => ({ ...f, wifiPassword: e.target.value }))}
              placeholder="Kosongkan bila tanpa sandi"
              className={cx(input, 'mt-1 bg-white')}
            />
          </div>
          <button type="submit" className={cx(btn, 'w-full bg-kopi-950 text-white hover:bg-kopi-800')}>
            Simpan
          </button>
        </form>
      </Sheet>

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
