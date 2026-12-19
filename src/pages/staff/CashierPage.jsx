import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Banknote,
  Bell,
  BellOff,
  Check,
  ChefHat,
  LayoutGrid,
  LogOut,
  NotebookPen,
  PackageX,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Trash2,
  Undo2,
  Users,
  XCircle,
} from 'lucide-react';
import { categories } from '../../data/menu';
import {
  createOrder,
  getStaffSession,
  logoutStaff,
  saveMenuItem,
  setPaymentStatus,
  payTable,
  updateOrderStatus,
  updateOrderTable,
} from '../../lib/api';
import { useMenu, useNow, useOnline, useOrders, useSettings, useTables } from '../../lib/hooks';
import { formatRupiah, formatTime } from '../../utils/format';
import {
  ACTIVE_STATUSES,
  ORDER_STATUS,
  cartKey,
  groupPortionNotes,
  cartLines,
  countItems,
  lineName,
  nextStatus,
  paymentMethodLabel,
  prevStatus,
  isPaid,
} from '../../utils/order';
import {
  ConfirmSheet,
  EmptyState,
  Loading,
  MenuThumb,
  OrderHead,
  OrderItemList,
  orderTone,
  dragCard,
  useDropColumn,
  PageHeader,
  PaymentBadge,
  Sheet,
  StatusBadge,
  Stepper,
  btn,
  btnPrimary,
  Segmented,
  Switch,
  btnSecondary,
  categoryOptions,
  cx,
  iconBtn,
  input,
  panel,
} from '../../components/ui';
import { playSoftChime } from './chime';

function PrintableReceipt({ order, wifi, preview = false }) {
  if (!order) return null;
  return (
    <div className={preview ? 'rounded-[10px] border border-dashed border-kopi-300 bg-white p-4 text-black' : 'print-area hidden print:block print:p-6 print:text-black'}>
      <div className="mx-auto max-w-[300px] font-mono text-xs">
        <p className="text-center text-sm font-bold">WEDANG UWUH BU NGADI</p>
        <p className="text-center">Jl. Patuk–Tawang KM 4, Gunungkidul</p>
        <hr className="my-2 border-dashed border-black" />
        <p>Kode : {order.code}</p>
        <p>Meja : {order.tableName}</p>
        {order.customerName && <p>Nama : {order.customerName}</p>}
        <p>Waktu: {formatTime(order.createdAt)}</p>
        <hr className="my-2 border-dashed border-black" />
        {order.items.map((it, idx) => (
          <div key={idx} className="mb-1">
            <div className="flex justify-between">
              <span>
                {it.qty}x {lineName(it)}
              </span>
              <span>{formatRupiah(it.price * it.qty)}</span>
            </div>
            {it.note && <p className="text-[10px]">  + {it.note}</p>}
          </div>
        ))}
        <hr className="my-2 border-dashed border-black" />
        <div className="flex justify-between font-bold">
          <span>TOTAL</span>
          <span>{formatRupiah(order.total)}</span>
        </div>
        <p className="mt-1">
          Bayar: {paymentMethodLabel(order)} ({order.paymentStatus === 'lunas' ? 'LUNAS' : 'BELUM LUNAS'})
        </p>
        {wifi?.wifiName && (
          <>
            <hr className="my-2 border-dashed border-black" />
            <p className="text-center">WiFi : {wifi.wifiName}</p>
            {wifi.wifiPassword && <p className="text-center">Sandi: {wifi.wifiPassword}</p>}
          </>
        )}
        <p className="mt-3 text-center">Matur nuwun sampun rawuh!</p>
      </div>
    </div>
  );
}

// Tiket pesanan: kode & waktu, meja besar, item, lalu bayar + aksi
const ticket = 'rounded-[12px] border shadow-[0_1px_2px_rgb(21_17_13/0.05)]';

function OrderCard({ order, now, onSelect, onAdvance, onTogglePaid, onPrint }) {
  const next = nextStatus(order.status);
  const currentInfo = ORDER_STATUS[order.status] ?? ORDER_STATUS.diterima;
  // QRIS lunas otomatis; kasir hanya mengubah status bayar untuk pesanan bayar di kasir
  const canTogglePaid = order.paymentMethod !== 'qris';

  return (
    <article {...dragCard(order)} className={cx(ticket, isPaid(order) && 'cursor-grab active:cursor-grabbing', orderTone(order))}>
      <button type="button" onClick={() => onSelect(order)} className="group block w-full px-4 pt-3.5 text-left">
        <OrderHead order={order} now={now} hoverTitle />
      </button>

      <OrderItemList items={order.items} className="mt-3 px-4" />

      <div className="mx-4 mt-3.5 flex items-center justify-between gap-2 border-t border-(--staff-line) pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <PaymentBadge status={order.paymentStatus} />
          <span className="text-[12px] text-kopi-500">{paymentMethodLabel(order)}</span>
        </div>
        <span className="text-[15px] font-semibold tabular-nums text-kopi-950">{formatRupiah(order.total)}</span>
      </div>

      <div className="flex items-center gap-1.5 p-3">
        {canTogglePaid && (
          <button
            type="button"
            onClick={() => onTogglePaid(order)}
            className={cx(
              'min-h-[44px] flex-auto whitespace-nowrap rounded-[8px] px-1 text-[13px] font-semibold transition-colors',
              isPaid(order)
                ? 'bg-(--staff-track) text-kopi-800 hover:bg-kopi-100'
                : 'bg-[#166534] text-[#fff] hover:bg-[#14532d]',
            )}
          >
            {isPaid(order) ? 'Batal lunas' : 'Tandai lunas'}
          </button>
        )}
        <button type="button" onClick={() => onPrint(order)} className={cx(iconBtn, 'bg-(--staff-track)')} aria-label={`Cetak struk ${order.code}`}>
          <Printer strokeWidth={1.75} className="size-4" />
        </button>
        {next && (
          <button
            type="button"
            disabled={!isPaid(order)}
            onClick={() => onAdvance(order, next)}
            className="min-h-[44px] flex-auto whitespace-nowrap rounded-[8px] bg-kopi-950 px-1 text-[13px] font-semibold text-white transition-colors hover:bg-kopi-800 disabled:cursor-not-allowed disabled:bg-kopi-200 disabled:text-kopi-600"
          >
            {isPaid(order) ? currentInfo.action : 'Menunggu bayar'}
          </button>
        )}
      </div>
    </article>
  );
}

function OrderDetailSheet({ order, tables, onClose, onStatus, onPayment, onChangeTable, onCancel, onPrint }) {
  const [tableCode, setTableCode] = useState(order?.tableCode ?? '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (order) setTableCode(order.tableCode);
  }, [order]);

  if (!order) return null;

  const prev = prevStatus(order.status);
  const next = nextStatus(order.status);
  const currentInfo = ORDER_STATUS[order.status] ?? ORDER_STATUS.diterima;

  const saveTable = async () => {
    if (!tableCode || tableCode === order.tableCode) return;
    setBusy(true);
    try {
      await onChangeTable(order, tableCode);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={Boolean(order)}
      onClose={onClose}
      title={`${order.tableName} · ${order.code}`}
      subtitle={`${order.customerName || 'Pelanggan'} · Masuk pukul ${formatTime(order.createdAt)}`}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <PaymentBadge status={order.paymentStatus} />
          <span className="rounded-full bg-kopi-100 px-2.5 py-1 text-xs font-medium text-kopi-700">
            {paymentMethodLabel(order)}
          </span>
        </div>

        {/* Rincian item */}
        <ul className="divide-y divide-(--staff-line) rounded-[10px] border border-(--staff-line) px-4 text-sm">
          {order.items.map((it, idx) => (
            <li key={idx} className="py-2.5">
              <div className="flex justify-between gap-2">
                <span className="text-kopi-900">
                  <strong>{it.qty}×</strong> {lineName(it)}
                </span>
                <span className="shrink-0 font-semibold tabular-nums">{formatRupiah(it.price * it.qty)}</span>
              </div>
              {it.note && <p className="mt-0.5 text-xs font-medium text-terakota-700">+ {it.note}</p>}
            </li>
          ))}
          <li className="flex justify-between py-3 font-bold text-kopi-950">
            <span>Total</span>
            <span className="tabular-nums">{formatRupiah(order.total)}</span>
          </li>
        </ul>

        {/* Koreksi nomor meja (Project Plan hal. 16 wajib) */}
        {order.orderType !== 'bungkus' && tables?.length > 0 && (
          <div className="rounded-[10px] border border-(--staff-line) p-3.5">
            <label htmlFor="change-table-select" className="block text-xs font-semibold text-kopi-800">
              Koreksi nomor meja (bila QR tertukar)
            </label>
            <div className="mt-2 flex gap-2">
              <select
                id="change-table-select"
                value={tableCode}
                onChange={(e) => setTableCode(e.target.value)}
                className={cx(input, 'min-h-[44px] flex-1')}
              >
                {tables.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code} — {t.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || tableCode === order.tableCode}
                onClick={saveTable}
                className={cx(btnSecondary, 'min-h-[44px] shrink-0 px-4')}
              >
                Simpan meja
              </button>
            </div>
          </div>
        )}

        {/* Aksi status & pembayaran */}
        <div className="space-y-2.5 border-t border-(--staff-line) pt-4">
          {order.status !== 'dibatalkan' && (
            <div className="flex flex-wrap gap-2">
              {prev && (
                <button
                  type="button"
                  onClick={() => onStatus(order, prev)}
                  className={cx(btnSecondary, 'flex-1')}
                >
                  <Undo2 strokeWidth={1.75} className="size-4" aria-hidden="true" />
                  Kembali ke {ORDER_STATUS[prev].label}
                </button>
              )}
              {next && (
                <button
                  type="button"
                  disabled={!isPaid(order)}
                  onClick={() => onStatus(order, next)}
                  className={cx(btnPrimary, 'flex-1 disabled:cursor-not-allowed disabled:opacity-50')}
                >
                  {isPaid(order) ? currentInfo.action : 'Lunasi dulu untuk memproses'}
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {order.paymentMethod !== 'qris' && (
              <button
                type="button"
                onClick={() => onPayment(order)}
                className={cx(btnSecondary, 'flex-1')}
              >
                <Check strokeWidth={1.75} className="size-4 text-terakota-700" aria-hidden="true" />
                {isPaid(order) ? 'Batal lunas' : `Tandai lunas (${formatRupiah(order.total)})`}
              </button>
            )}
            <button type="button" onClick={() => onPrint(order)} className={btnSecondary}>
              <Printer strokeWidth={1.75} className="size-4" aria-hidden="true" />
              Struk
            </button>
          </div>

          {order.status !== 'dibatalkan' && order.status !== 'selesai' && (
            <button
              type="button"
              onClick={() => onCancel(order)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#fdf1f0] text-sm font-semibold text-[#b42318] hover:bg-[#fbe2df]"
            >
              <XCircle strokeWidth={1.75} className="size-4" aria-hidden="true" />
              Batalkan pesanan
            </button>
          )}
        </div>
      </div>
    </Sheet>
  );
}

const QUICK_CASH = [20000, 50000, 100000];

// Catat pesanan bungkus: ketuk menu untuk menambah, nota di kanan
function WalkInPosView({ menu, staffName, onCreated }) {
  const [cat, setCat] = useState('semua');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState('');
  const [portionNotes, setPortionNotes] = useState({}); // { key: ['catatan porsi 1', 'porsi 2', ...] }
  const [noteOpen, setNoteOpen] = useState(null); // key baris yang catatannya sedang dibuka
  const [paymentMethod, setPaymentMethod] = useState('kasir');
  const [cashReceived, setCashReceived] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const visibleMenu = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (menu ?? []).filter((m) => {
      if (cat !== 'semua' && m.category !== cat) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q);
    });
  }, [menu, cat, query]);

  const lines = useMemo(() => cartLines(menu ?? [], cart), [menu, cart]);
  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);
  const cashNum = Number(cashReceived) || 0;
  const change = paymentMethod === 'kasir' && cashNum >= total ? cashNum - total : 0;

  const setQty = (key, qty) => {
    setCart((prev) => {
      const next = { ...prev };
      if (qty > 0) next[key] = qty;
      else delete next[key];
      return next;
    });
  };

  const notesOf = (line) => (portionNotes[line.key] ?? []).slice(0, line.qty);
  const setPortionNote = (key, i, value) =>
    setPortionNotes((prev) => {
      const next = [...(prev[key] ?? [])];
      next[i] = value;
      return { ...prev, [key]: next };
    });

  const submitWalkIn = async (e) => {
    e.preventDefault();
    if (lines.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const order = await createOrder({
        orderType: 'bungkus',
        tableCode: 'BUNGKUS',
        customerName: customerName.trim() || 'Pelanggan Bungkus',
        paymentMethod,
        paymentStatus: 'lunas',
        cashReceived: paymentMethod === 'kasir' && cashNum > 0 ? cashNum : total,
        cashChange: change,
        cashierName: staffName,
        items: lines.flatMap((l) =>
          groupPortionNotes(l.qty, notesOf(l)).map((g) => ({ menuId: l.menuId, choiceId: l.choiceId, ...g })),
        ),
      });
      setCart({});
      setCustomerName('');
      setPortionNotes({});
      setNoteOpen(null);
      setCashReceived('');
      onCreated(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 pb-20 lg:grid-cols-[1fr_380px] lg:pb-0 xl:grid-cols-[1fr_420px]">
      <section aria-label="Daftar menu" className="min-w-0">
        <div className="relative">
          <Search
            strokeWidth={1.75}
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-kopi-500"
            aria-hidden="true"
          />
          <label htmlFor="pos-search" className="sr-only">
            Cari menu
          </label>
          <input
            id="pos-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari menu…"
            className={cx(input, 'bg-white pl-10')}
          />
        </div>

        <Segmented
          label="Kategori menu"
          options={categoryOptions(categories)}
          value={cat}
          onChange={setCat}
          className="mt-3"
        />

        {visibleMenu.length === 0 ? (
          <p className="py-14 text-center text-sm text-kopi-600">Menu tidak ditemukan.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {visibleMenu.map((item) => {
              const choices = item.option?.choices ?? [];
              const defaultKey = cartKey(item.id, choices[0]?.id ?? null);
              const qty = choices.length
                ? choices.reduce((sum, c) => sum + (cart[cartKey(item.id, c.id)] ?? 0), 0)
                : cart[defaultKey] ?? 0;
              const actions = choices.length > 1 ? choices : [{ id: choices[0]?.id ?? null, name: 'Tambah' }];
              return (
                <div
                  key={item.id}
                  className={cx(
                    'relative flex flex-col rounded-[12px] border bg-white p-2 shadow-[0_1px_2px_rgb(21_17_13/0.04)] transition-[border-color,box-shadow]',
                    !item.available
                      ? 'border-(--staff-line) opacity-60'
                      : qty > 0
                        ? 'border-kopi-950 shadow-[0_0_0_1px_var(--color-kopi-950)]'
                        : 'border-(--staff-line) hover:border-kopi-300',
                  )}
                >
                  <button
                    type="button"
                    disabled={!item.available}
                    onClick={() => setQty(defaultKey, (cart[defaultKey] ?? 0) + 1)}
                    aria-label={
                      item.available
                        ? `Tambah ${item.name}${choices[0] ? ` ${choices[0].name}` : ''}${qty ? `, sudah ${qty}` : ''}`
                        : `${item.name} habis`
                    }
                    className="flex w-full flex-1 flex-col text-left disabled:cursor-not-allowed"
                  >
                    <MenuThumb
                      item={item}
                      className={cx('aspect-[4/3] h-auto w-full rounded-[8px]!', !item.available && 'grayscale')}
                      width={240}
                      height={180}
                    />
                    <span className="block px-1 pt-2.5 pb-1">
                      <span className="line-clamp-1 text-[14px] font-semibold text-kopi-950">{item.name}</span>
                      <span className="mt-0.5 block text-[13px] font-semibold tabular-nums text-kopi-600">
                        {formatRupiah(item.price)}
                      </span>
                    </span>
                  </button>
                  {!item.available ? (
                    <p className="mt-1.5 grid min-h-[46px] place-items-center rounded-[9px] bg-[#fdf1f0] text-[12px] font-semibold text-[#b42318]">
                      Habis
                    </p>
                  ) : (
                    <div className="mt-1.5 grid auto-cols-fr grid-flow-col gap-[2px] rounded-[9px] bg-(--staff-track) p-[3px]">
                      {actions.map((c) => {
                        const key = cartKey(item.id, c.id);
                        const n = cart[key] ?? 0;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setQty(key, n + 1)}
                            aria-label={`Tambah ${item.name}${choices.length > 1 ? ` ${c.name}` : ''}${n ? `, sudah ${n}` : ''}`}
                            className={cx(
                              'inline-flex min-h-[40px] items-center justify-center gap-1 rounded-[7px] text-[12px] font-semibold transition-colors',
                              n > 0
                                ? 'bg-white text-kopi-950 shadow-[0_1px_2px_rgb(21_17_13/0.1)]'
                                : 'text-kopi-600 hover:bg-white/70 hover:text-kopi-950',
                            )}
                          >
                            <Plus strokeWidth={2} className="size-3" aria-hidden="true" />
                            {c.name}
                            {n > 0 && <span className="tabular-nums text-terakota-700">{n}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {qty > 0 && (
                    <span className="pointer-events-none absolute top-3.5 right-3.5 grid h-7 min-w-7 place-items-center rounded-full bg-kopi-950 px-2 text-xs font-semibold tabular-nums text-white shadow-[0_0_0_2px_white]">
                      {qty}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <aside id="nota-bungkus" className={cx(panel, 'h-fit lg:sticky lg:top-[80px] lg:max-h-[calc(100dvh-96px)] lg:overflow-y-auto')}>
        <div className="flex min-h-[60px] items-center justify-between border-b border-(--staff-line) px-5">
          <h2 className="text-[16px] font-semibold text-kopi-950">Nota bungkus</h2>
          {lines.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCart({});
                setPortionNotes({});
              }}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-[6px] px-2 text-xs font-semibold text-[#b42318] hover:bg-[#fdf1f0]"
            >
              <Trash2 strokeWidth={1.75} className="size-3.5" aria-hidden="true" /> Kosongkan
            </button>
          )}
        </div>

        <form onSubmit={submitWalkIn} className="space-y-4 px-5 py-4">
          {lines.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-kopi-600">Belum ada item. Ketuk menu untuk menambah.</p>
          ) : (
            <ul className="space-y-1">
              {lines.map((l) => {
                const editing = noteOpen === l.key;
                const notes = notesOf(l);
                const filled = notes.map((n, i) => [i, n?.trim()]).filter(([, n]) => n);
                return (
                  <li key={l.key} className="py-2">
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium text-kopi-900">{lineName(l)}</p>
                        <p className="text-xs tabular-nums text-kopi-600">{formatRupiah(l.price * l.qty)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNoteOpen(editing ? null : l.key)}
                        aria-label={`Catatan per porsi untuk ${lineName(l)}`}
                        aria-expanded={editing}
                        title="Catatan per porsi"
                        className={cx(
                          'relative grid size-[44px] shrink-0 place-items-center rounded-[8px] transition-colors',
                          filled.length || editing ? 'bg-[#fdf4e7] text-[#9a4b0b]' : 'text-kopi-500 hover:bg-kopi-50 hover:text-kopi-900',
                        )}
                      >
                        <NotebookPen strokeWidth={1.75} className="size-[18px]" />
                        {filled.length > 0 && (
                          <span className="absolute -top-1 -right-1 grid size-[18px] place-items-center rounded-full bg-[#9a4b0b] text-[10px] font-semibold tabular-nums text-[#fff]">
                            {filled.length}
                          </span>
                        )}
                      </button>
                      <Stepper value={l.qty} onChange={(next) => setQty(l.key, next)} />
                    </div>
                    {editing ? (
                      <div className="mt-2 space-y-1.5 rounded-[10px] bg-kopi-50 p-2">
                        {Array.from({ length: l.qty }, (_, i) => (
                          <label key={i} className="flex items-center gap-2">
                            <span className="w-[52px] shrink-0 text-[12px] font-semibold text-kopi-600">Porsi {i + 1}</span>
                            <input
                              type="text"
                              autoFocus={i === 0}
                              value={notes[i] ?? ''}
                              onChange={(e) => setPortionNote(l.key, i, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape' || (e.key === 'Enter' && i === l.qty - 1)) {
                                  e.preventDefault();
                                  setNoteOpen(null);
                                }
                              }}
                              placeholder="Normal"
                              className={cx(input, 'min-h-[38px] bg-white text-[13px]')}
                            />
                          </label>
                        ))}
                      </div>
                    ) : (
                      filled.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setNoteOpen(l.key)}
                          className="mt-1 block w-full space-y-0.5 text-left text-[12px] font-medium text-terakota-700 hover:underline"
                        >
                          {filled.map(([i, n]) => (
                            <span key={i} className="block truncate">
                              Porsi {i + 1}: “{n}”
                            </span>
                          ))}
                        </button>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div>
            <label htmlFor="pos-customer" className="block text-xs font-semibold text-kopi-800">
              Nama pelanggan
            </label>
            <input
              id="pos-customer"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Mas Dimas"
              className={cx(input, 'mt-1 min-h-[44px] bg-white')}
            />
          </div>

          <fieldset>
            <legend className="text-xs font-semibold text-kopi-800">Bayar pakai</legend>
            <div className="mt-1 grid grid-cols-2 gap-[2px] rounded-[10px] bg-(--staff-track) p-[3px]">
              {[
                { id: 'kasir', label: 'Tunai', icon: Banknote },
                { id: 'qris', label: 'QRIS', icon: QrCode },
              ].map(({ id, label, icon: Icon }) => (
                <label
                  key={id}
                  className={cx(
                    'flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-terakota-700',
                    paymentMethod === id
                      ? 'bg-white text-kopi-950 shadow-[0_1px_2px_rgb(21_17_13/0.1)]'
                      : 'text-kopi-600 hover:text-kopi-950',
                  )}
                >
                  <input
                    type="radio"
                    name="posPayment"
                    value={id}
                    checked={paymentMethod === id}
                    onChange={() => setPaymentMethod(id)}
                    className="sr-only"
                  />
                  <Icon strokeWidth={1.75} className="size-4" aria-hidden="true" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          {paymentMethod === 'kasir' && total > 0 && (
            <div>
              <label htmlFor="pos-cash" className="block text-xs font-semibold text-kopi-800">
                Uang diterima
              </label>
              <input
                id="pos-cash"
                type="number"
                inputMode="numeric"
                min={0}
                step={1000}
                value={cashReceived}
                onChange={(e) => setCashReceived(e.target.value)}
                placeholder={String(total)}
                className={cx(input, 'mt-1 min-h-[44px] bg-white tabular-nums')}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[total, ...QUICK_CASH.filter((v) => v > total)].map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCashReceived(String(v))}
                    className="min-h-[40px] rounded-[8px] bg-(--staff-track) px-3 text-xs font-semibold tabular-nums text-kopi-800 hover:bg-kopi-100"
                  >
                    {i === 0 ? 'Uang pas' : formatRupiah(v)}
                  </button>
                ))}
              </div>
              {cashNum >= total && (
                <p className="mt-2 flex justify-between text-[13px] font-semibold text-[#166534]">
                  <span>Kembalian</span>
                  <span className="tabular-nums">{formatRupiah(change)}</span>
                </p>
              )}
            </div>
          )}

          <div className="flex items-baseline justify-between border-t border-(--staff-line) pt-3.5">
            <span className="text-sm font-semibold text-kopi-800">Total{itemCount ? ` · ${itemCount} item` : ''}</span>
            <span className="text-[24px] font-semibold tracking-[-0.02em] tabular-nums text-kopi-950">{formatRupiah(total)}</span>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#b42318]" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy || lines.length === 0} className={cx(btn, 'w-full bg-kopi-950 text-white hover:bg-kopi-800')}>
            {busy ? 'Menyimpan…' : 'Simpan & lunas'}
          </button>
        </form>
      </aside>

      {/* HP/tablet potret: ringkasan nota menempel di bawah supaya total selalu terlihat */}
      {lines.length > 0 && (
        <a
          href="#nota-bungkus"
          className="fixed inset-x-3 bottom-3 z-30 flex min-h-[52px] items-center justify-between rounded-[12px] bg-kopi-950 px-4 text-white shadow-lift lg:hidden"
        >
          <span className="text-sm font-semibold">{itemCount} item · lihat nota</span>
          <span className="text-[16px] font-bold tabular-nums">{formatRupiah(total)}</span>
        </a>
      )}
    </div>
  );
}


// Kasir menandai menu habis/tersedia saat stok berubah di tengah jam buka; ubah harga & nama tetap di admin
function StockView({ menu }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('semua');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const q = query.trim().toLowerCase();
  const items = (menu ?? []).filter(
    (m) => (cat === 'semua' || m.category === cat) && (!q || m.name.toLowerCase().includes(q)),
  );
  const soldOut = (menu ?? []).filter((m) => !m.available).length;

  const toggle = async (item) => {
    setBusyId(item.id);
    setError('');
    try {
      await saveMenuItem({ ...item, available: !item.available });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-label="Ketersediaan menu" className="mx-auto max-w-[1180px]">
      <PageHeader
        title="Stok menu hari ini"
        subtitle={soldOut ? `${soldOut} menu habis dan disembunyikan dari pelanggan.` : 'Semua menu tersedia.'}
      >
        <div className="relative w-full sm:w-[260px]">
          <Search strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-kopi-500" aria-hidden="true" />
          <label htmlFor="stock-search" className="sr-only">Cari menu</label>
          <input id="stock-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari menu…" className={cx(input, 'bg-white pl-10')} />
        </div>
      </PageHeader>

      <Segmented label="Kategori menu" options={categoryOptions(categories)} value={cat} onChange={setCat} className="mt-5" />

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-[#b42318]">{error}</p>
      )}

      {items.length === 0 ? (
        <p className="py-14 text-center text-sm text-kopi-600">Menu tidak ditemukan.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <li
              key={item.id}
              className={cx(
                panel,
                'flex items-center gap-3 p-2 pr-1.5 transition-colors',
                !item.available && 'border-[#f1d4d0] bg-[#fdf6f5]',
              )}
            >
              <MenuThumb
                item={item}
                className={cx('size-[60px] rounded-[8px]!', !item.available && 'grayscale opacity-70')}
                width={60}
                height={60}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold text-kopi-950">{item.name}</span>
                <span className={cx('mt-0.5 block text-[12px] tabular-nums', item.available ? 'text-kopi-500' : 'font-semibold text-[#b42318]')}>
                  {item.available
                    ? `${categories.find((c) => c.id === item.category)?.shortName ?? ''} · ${formatRupiah(item.price)}`
                    : 'Habis hari ini'}
                </span>
              </span>
              <Switch
                checked={item.available}
                onChange={() => toggle(item)}
                disabled={busyId === item.id}
                label={`${item.name} tersedia`}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function CashierPage() {
  const { data: orders, loading } = useOrders();
  const { data: menu } = useMenu();
  const { data: tables } = useTables();
  const { data: settings } = useSettings();
  const online = useOnline();
  const now = useNow(1000);
  const staff = getStaffSession();
  const navigate = useNavigate();

  const [mode, setMode] = useState('pos'); // 'pos' | 'antrean' | 'stok'
  const [view, setView] = useState('status'); // 'status' | 'meja' | 'selesai'
  const [typeFilter, setTypeFilter] = useState('semua'); // 'semua' | 'meja' | 'bungkus'
  const [soundOn, setSoundOn] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [printOrder, setPrintOrder] = useState(null);
  const [toast, setToast] = useState('');

  // Bunyi notifikasi lembut saat pesanan baru masuk
  const prevCountRef = useRef(null);
  useEffect(() => {
    if (!orders) return;
    if (prevCountRef.current !== null && orders.length > prevCountRef.current) {
      const latest = orders[orders.length - 1];
      if (soundOn) playSoftChime();
      setToast(`Pesanan baru masuk dari ${latest.tableName} (${latest.code})`);
    }
    prevCountRef.current = orders.length;
  }, [orders, soundOn]);

  // Dapur menandai siap → kasir dapat bunyi + toast, tanpa perlu bolak-balik
  const readyIdsRef = useRef(null);
  useEffect(() => {
    if (!orders) return;
    const ready = orders.filter((o) => o.status === 'siap_diantar');
    const fresh = readyIdsRef.current ? ready.filter((o) => !readyIdsRef.current.has(o.id)) : [];
    if (fresh.length) {
      if (soundOn) playSoftChime();
      setToast(`Siap diambil: ${fresh.map((o) => `${o.tableName} (${o.code})`).join(', ')}`);
    }
    readyIdsRef.current = new Set(ready.map((o) => o.id));
  }, [orders, soundOn]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredOrders = useMemo(() => {
    return (orders ?? []).filter((o) => {
      if (typeFilter === 'meja' && o.orderType === 'bungkus') return false;
      if (typeFilter === 'bungkus' && o.orderType !== 'bungkus') return false;
      return true;
    });
  }, [orders, typeFilter]);

  const activeOrders = filteredOrders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const finishedOrders = filteredOrders
    .filter((o) => o.status === 'selesai' || o.status === 'dibatalkan')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Kelompokkan pesanan aktif per meja (rombongan dari banyak HP)
  const byTable = useMemo(() => {
    const groups = new Map();
    for (const o of activeOrders) {
      const prev = groups.get(o.tableCode) ?? {
        tableCode: o.tableCode,
        tableName: o.tableName,
        orders: [],
        total: 0,
        unpaidTotal: 0,
        soloUnpaid: 0,
      };
      prev.orders.push(o);
      prev.total += o.total;
      // Tagihan grup tidak termasuk anggota yang memilih bayar sendiri
      if (o.paymentStatus !== 'lunas' && o.status !== 'dibatalkan') {
        if (o.paySeparately) prev.soloUnpaid += 1;
        else prev.unpaidTotal += o.total;
      }
      groups.set(o.tableCode, prev);
    }
    return [...groups.values()];
  }, [activeOrders]);

  const selectedOrder = (orders ?? []).find((o) => o.id === selectedId) ?? null;

  const handleAdvance = async (order, targetStatus) => {
    await updateOrderStatus(order.id, targetStatus);
  };

  const [dragOver, dropProps] = useDropColumn((id, status) => {
    const o = (orders ?? []).find((x) => x.id === id);
    if (o && isPaid(o) && o.status !== status) updateOrderStatus(id, status);
  });

  const handleTogglePaid = async (order) => {
    await setPaymentStatus(order.id, isPaid(order) ? 'belum_bayar' : 'lunas');
  };

  const handleChangeTable = async (order, newTableCode) => {
    await updateOrderTable(order.id, newTableCode);
    setToast(`Pesanan ${order.code} dipindahkan ke ${newTableCode}.`);
  };

  // Buka pratinjau struk dulu; cetak lewat dialog browser (printer kasir / simpan PDF)
  const handlePrint = (order) => setPrintOrder(order);

  const handleLogout = () => {
    logoutStaff();
    navigate('/masuk', { replace: true });
  };

  const tabs = [
    { id: 'pos', label: 'Catat pesanan', short: 'Catat', icon: ShoppingBag },
    { id: 'antrean', label: 'Pesanan', icon: ChefHat, count: activeOrders.length },
    { id: 'stok', label: 'Stok menu', short: 'Stok', icon: PackageX, count: (menu ?? []).filter((m) => !m.available).length || undefined },
  ];

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-kopi-950 text-kopi-200">
        <div className="flex h-[60px] items-stretch gap-2 px-2 sm:gap-4 sm:px-6 lg:px-8">
          <div className="hidden items-center gap-2.5 sm:flex">
            <img src="/images/logo-bungadi.webp" alt="" width={36} height={36} className="size-9 rounded-[8px] ring-1 ring-emas/30" />
            <div className="hidden leading-tight md:block">
              <p className="text-[14px] font-semibold text-white">Kasir</p>
              <p className="max-w-[160px] truncate text-xs text-kopi-300">{staff?.name ?? 'Kasir'}</p>
            </div>
          </div>

          <nav aria-label="Layar kasir" className="flex sm:ml-4">
            {tabs.map(({ id, label, short, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                aria-current={mode === id ? 'page' : undefined}
                className={cx(
                  'flex items-center gap-1.5 border-b-2 px-2 text-[14px] font-semibold transition-colors sm:gap-2 sm:px-4',
                  mode === id ? 'border-emas text-white' : 'border-transparent text-kopi-300 hover:text-white',
                )}
              >
                <Icon strokeWidth={1.75} className="hidden size-[18px] sm:block" aria-hidden="true" />
                <span className="sm:hidden">{short ?? label}</span>
                <span className="hidden sm:inline">{label}</span>
                {count !== undefined && (
                  <span className="rounded-[4px] bg-white/10 px-1.5 text-xs tabular-nums text-white">{count}</span>
                )}
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center">
            <span className="hidden items-center gap-1.5 px-2 text-xs lg:inline-flex">
              <span className={cx('size-2 rounded-full', online ? 'bg-[#4ade80]' : 'bg-[#f87171]')} aria-hidden="true" />
              {online ? 'Online' : 'Offline'}
              <span className="ml-2 tabular-nums text-white">{formatTime(new Date(now).toISOString())}</span>
            </span>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="grid size-[44px] place-items-center rounded-[8px] hover:bg-white/5 hover:text-white"
              aria-label={soundOn ? 'Matikan bunyi notifikasi' : 'Nyalakan bunyi notifikasi'}
              aria-pressed={soundOn}
            >
              {soundOn ? <Bell strokeWidth={1.75} className="size-[18px] text-emas" /> : <BellOff strokeWidth={1.75} className="size-[18px]" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="grid size-[44px] place-items-center rounded-[8px] hover:bg-white/5 hover:text-white"
              aria-label="Keluar"
            >
              <LogOut strokeWidth={1.75} className="size-[18px]" />
            </button>
          </div>
        </div>
      </header>

      <div className="px-4 py-5 sm:px-6 lg:px-8">
        {toast && (
          <div
            role="status"
            className="no-print mb-4 flex items-center justify-between gap-2 rounded-[10px] border border-(--staff-line) bg-white px-4 py-2.5 text-sm font-medium text-kopi-900 shadow-[0_4px_16px_rgb(21_17_13/0.06)]"
          >
            <span>{toast}</span>
            <button type="button" onClick={() => setToast('')} className="min-h-[36px] px-2 text-xs font-semibold text-kopi-600 hover:text-kopi-950">
              Tutup
            </button>
          </div>
        )}

        {loading ? (
          <Loading text="Memuat pesanan…" />
        ) : mode === 'stok' ? (
          <StockView menu={menu} />
        ) : mode === 'pos' ? (
          <WalkInPosView
            menu={menu}
            staffName={staff?.name ?? 'Kasir'}
            onCreated={(order) => {
              setMode('antrean');
              setToast(`Pesanan bungkus ${order.code} tersimpan dan masuk antrean dapur.`);
            }}
          />
        ) : (
          <div className="no-print">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Segmented
                label="Tampilan pesanan"
                value={view}
                onChange={setView}
                options={[
                  { id: 'status', label: 'Per status' },
                  { id: 'meja', label: 'Per meja' },
                  { id: 'selesai', label: 'Selesai', count: finishedOrders.length },
                ]}
              />
              <Segmented
                  label="Jenis pesanan"
                  value={typeFilter}
                  onChange={setTypeFilter}
                  options={[
                    { id: 'semua', label: 'Semua' },
                    { id: 'meja', label: 'Meja' },
                    { id: 'bungkus', label: 'Bungkus' },
                  ]}
                />
            </div>

            {/* Rel tiket: tiap kolom status diawali garis tebal seperti rel nota di dapur */}
            {view === 'status' && (
              <div className="mt-5 grid items-start gap-4 lg:grid-cols-3">
                {ACTIVE_STATUSES.map((st) => {
                  const info = ORDER_STATUS[st];
                  const colOrders = activeOrders
                    .filter((o) => o.status === st)
                    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

                  return (
                    <section
                      key={st}
                      aria-label={info.label}
                      {...dropProps(st)}
                      className={cx('min-h-[200px] rounded-[14px] p-2 transition-colors', dragOver === st ? 'bg-kopi-200/70 outline-2 outline-dashed outline-kopi-400' : 'bg-(--staff-track)/70')}
                    >
                      <div className="flex min-h-[40px] items-center justify-between px-2">
                        <h2 className="flex items-center gap-2 text-[14px] font-semibold text-kopi-950">
                          <span className={cx('size-2 rounded-full', info.dot)} aria-hidden="true" />
                          {info.label}
                        </h2>
                        <span className="min-w-6 rounded-[6px] bg-white px-1.5 text-center text-[12px] font-semibold tabular-nums text-kopi-700 shadow-[0_1px_1px_rgb(21_17_13/0.06)]">
                          {colOrders.length}
                        </span>
                      </div>

                      {colOrders.length === 0 ? (
                        <p className="py-10 text-center text-[13px] text-kopi-500">Belum ada pesanan</p>
                      ) : (
                        <div className="mt-1 space-y-2">
                          {colOrders.map((order) => (
                            <OrderCard
                              key={order.id}
                              order={order}
                              now={now}
                              onSelect={(o) => setSelectedId(o.id)}
                              onAdvance={handleAdvance}
                              onTogglePaid={handleTogglePaid}
                              onPrint={handlePrint}
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            {/* Per meja: tagihan gabungan rombongan dari banyak HP */}
            {view === 'meja' && (
              <div className="mt-5">
                {byTable.length === 0 ? (
                  <EmptyState icon={Users} title="Belum ada meja aktif">
                    Pesanan dari QR meja dikelompokkan di sini.
                  </EmptyState>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {byTable.map((group) => (
                      <section key={group.tableCode} className={cx(panel, 'overflow-hidden')}>
                        <div className="flex items-start justify-between gap-3 px-4 pt-4">
                          <div>
                            <h2 className="text-[17px] font-semibold leading-snug text-kopi-950">{group.tableName}</h2>
                            <p className="text-[13px] text-kopi-600">
                              {group.orders.length} pesanan · {group.orders.reduce((s, o) => s + countItems(o.items), 0)} item
                            </p>
                          </div>
                          <p className="text-[17px] font-semibold tabular-nums text-kopi-950">{formatRupiah(group.total)}</p>
                        </div>

                        <ul className="mt-3 divide-y divide-(--staff-line) border-y border-(--staff-line)">
                          {group.orders.map((o) => (
                            <li key={o.id}>
                              <button
                                type="button"
                                onClick={() => setSelectedId(o.id)}
                                className="flex min-h-[52px] w-full items-center justify-between gap-2 px-4 py-2 text-left hover:bg-kopi-50"
                              >
                                <span className="min-w-0">
                                  <span className="block truncate text-[14px] font-semibold text-kopi-950">
                                    #{o.code} · {o.customerName || 'Pelanggan'}
                                  </span>
                                  <span className="block text-xs tabular-nums text-kopi-600">
                                    {countItems(o.items)} item · {formatRupiah(o.total)}
                                  </span>
                                </span>
                                <span className="flex shrink-0 flex-col items-end gap-1">
                                  <StatusBadge status={o.status} />
                                  <PaymentBadge status={o.paymentStatus} />
                                  {o.paySeparately && o.paymentStatus !== 'lunas' && (
                                    <span className="text-[11px] font-semibold text-kopi-600">Bayar sendiri</span>
                                  )}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>

                        <div className="p-4">
                          {group.unpaidTotal > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                payTable(group.tableCode)
                                  .then(() => setToast(`Tagihan grup ${group.tableName} lunas.`))
                                  .catch((err) => setToast(err.message))
                              }
                              className={cx(btn, 'w-full bg-kopi-950 text-white hover:bg-kopi-800')}
                            >
                              Lunasi grup · {formatRupiah(group.unpaidTotal)}
                            </button>
                          ) : group.soloUnpaid === 0 ? (
                            <p className="text-center text-[13px] font-semibold text-[#166534]">Semua sudah lunas</p>
                          ) : null}
                          {group.soloUnpaid > 0 && (
                            <p className="mt-2 text-center text-xs text-kopi-600">
                              {group.soloUnpaid} pesanan bayar sendiri, lunasi lewat detail pesanannya.
                            </p>
                          )}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Selesai: daftar log, bukan kartu */}
            {view === 'selesai' && (
              <div className="mt-5">
                {finishedOrders.length === 0 ? (
                  <EmptyState icon={Check} title="Belum ada pesanan selesai">
                    Pesanan yang sudah diambil atau dibatalkan tercatat di sini.
                  </EmptyState>
                ) : (
                  <ul className={cx(panel, 'divide-y divide-(--staff-line) overflow-hidden')}>
                    {finishedOrders.map((o) => (
                      <li key={o.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(o.id)}
                          className="grid min-h-[56px] w-full grid-cols-[52px_1fr_auto] items-center gap-3 px-4 py-2.5 text-left hover:bg-kopi-50 sm:grid-cols-[60px_1fr_auto_auto_110px]"
                        >
                          <span className="text-[13px] tabular-nums text-kopi-600">{formatTime(o.createdAt)}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-[14px] font-semibold text-kopi-950">{o.tableName}</span>
                            <span className="block truncate text-xs text-kopi-600">
                              #{o.code} · {o.customerName || 'Pelanggan'}
                            </span>
                          </span>
                          <span className="hidden sm:block"><StatusBadge status={o.status} /></span>
                          <span className="hidden sm:block"><PaymentBadge status={o.paymentStatus} /></span>
                          <span className="text-right text-[14px] font-semibold tabular-nums text-kopi-950">{formatRupiah(o.total)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Drawer detail pesanan (ubah meja, undo status, batal, cetak) */}
      <OrderDetailSheet
        order={selectedOrder}
        tables={tables}
        onClose={() => setSelectedId(null)}
        onStatus={handleAdvance}
        onPayment={handleTogglePaid}
        onChangeTable={handleChangeTable}
        onCancel={(o) => setCancelTarget(o)}
        onPrint={handlePrint}
      />

      <ConfirmSheet
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={async () => {
          if (!cancelTarget) return;
          await updateOrderStatus(cancelTarget.id, 'dibatalkan');
          setSelectedId(null);
          setToast(`Pesanan ${cancelTarget.code} dibatalkan.`);
        }}
        title={`Batalkan pesanan ${cancelTarget?.code ?? ''}?`}
        description="Status pesanan berubah jadi Dibatalkan dan pindah ke tab Selesai."
        confirmLabel="Ya, batalkan"
        danger
      />

      <Sheet
        open={Boolean(printOrder)}
        onClose={() => setPrintOrder(null)}
        title={`Struk ${printOrder?.code ?? ''}`}
        subtitle="Periksa dulu, lalu cetak ke printer kasir."
        footer={
          <button type="button" onClick={() => window.print()} className={cx(btn, 'w-full bg-kopi-950 text-white hover:bg-kopi-800')}>
            <Printer strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Cetak struk
          </button>
        }
      >
        <PrintableReceipt order={printOrder} wifi={settings} preview />
      </Sheet>

      <PrintableReceipt order={printOrder} wifi={settings} />
    </>
  );
}
