import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellOff, CookingPot, Inbox, LogOut, Undo2 } from 'lucide-react';
import { getStaffSession, logoutStaff, updateOrderStatus } from '../../lib/api';
import { useNow, useOnline, useOrders } from '../../lib/hooks';
import { formatTime } from '../../utils/format';
import { ORDER_STATUS, isPaid, kitchenSince } from '../../utils/order';
import { Loading, OrderHead, OrderItemList, cx, dragCard, orderTone, useDropColumn } from '../../components/ui';
import { playSoftChime } from './chime';

// Dapur hanya urus racikan: Baru → Diproses → Siap diambil. Tanpa harga & pembayaran.
const COLUMNS = [
  { status: 'diterima', title: 'Baru', hint: 'Menunggu diracik', empty: 'Belum ada pesanan baru', icon: Inbox, action: 'Mulai proses', next: 'diproses' },
  { status: 'diproses', title: 'Diproses', hint: 'Sedang diracik', empty: 'Tidak ada yang sedang diracik', icon: CookingPot, action: 'Siap diambil', next: 'siap_diantar', back: 'diterima' },
];

function KitchenCard({ order, now, col, onMove }) {
  const [busy, setBusy] = useState(false);
  const move = async (status) => {
    setBusy(true);
    try {
      await onMove(order, status);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article {...dragCard(order)} className={cx('rounded-[12px] border px-4 pt-3.5 pb-3', isPaid(order) && 'cursor-grab active:cursor-grabbing', 'shadow-[0_1px_2px_rgb(21_17_13/0.05)]', orderTone(order))}>
      <div>
        <OrderHead order={order} now={now} since={kitchenSince(order)} large />
      </div>
      <OrderItemList items={order.items} className="mt-4" large />

      <div className="mt-3.5 flex gap-2 border-t border-(--staff-line) pt-3">
        {col.back && (
          <button
            type="button"
            disabled={busy}
            onClick={() => move(col.back)}
            className="grid min-h-[56px] w-[56px] place-items-center rounded-[8px] bg-(--staff-track) text-kopi-700 hover:bg-kopi-100"
            aria-label={`Kembalikan ${order.code} ke ${ORDER_STATUS[col.back].label}`}
            title="Kembalikan ke Baru"
          >
            <Undo2 strokeWidth={1.75} className="size-5" />
          </button>
        )}
        <button
          type="button"
          disabled={busy || !isPaid(order)}
          onClick={() => move(col.next)}
          className="min-h-[56px] flex-1 rounded-[8px] bg-kopi-950 px-3 text-[18px] font-semibold text-white hover:bg-kopi-800 disabled:cursor-not-allowed disabled:bg-kopi-200 disabled:text-kopi-600"
        >
          {isPaid(order) ? col.action : 'Menunggu bayar di kasir'}
        </button>
      </div>
    </article>
  );
}

// Pesanan baru masuk dapur setelah lunas. Yang sudah diracik tetap tampil walau status bayarnya dikoreksi kasir.
const inKitchen = (o) => o.status === 'diproses' || (o.status === 'diterima' && isPaid(o));

export default function KitchenPage() {
  const { data: orders, loading } = useOrders();
  const online = useOnline();
  const now = useNow(1000);
  const staff = getStaffSession();
  const navigate = useNavigate();
  const [soundOn, setSoundOn] = useState(true);
  const [dragOver, dropProps] = useDropColumn((id, status) => {
    const o = (orders ?? []).find((x) => x.id === id);
    if (o && isPaid(o) && o.status !== status) updateOrderStatus(id, status);
  });

  const queue = useMemo(
    () =>
      (orders ?? [])
        .filter(inKitchen)
        .sort((a, b) => new Date(kitchenSince(a)) - new Date(kitchenSince(b))),
    [orders],
  );

  // Bunyi saat pesanan lunas masuk kolom Baru
  const seenRef = useRef(null);
  useEffect(() => {
    if (!orders) return;
    const ids = orders.filter((o) => o.status === 'diterima' && isPaid(o)).map((o) => o.id);
    if (seenRef.current && soundOn && ids.some((id) => !seenRef.current.has(id))) playSoftChime();
    seenRef.current = new Set(ids);
  }, [orders, soundOn]);

  const headerBtn = 'grid size-[44px] place-items-center rounded-[8px] hover:bg-white/5 hover:text-white';

  return (
    <>
      <header className="sticky top-0 z-40 bg-kopi-950 text-kopi-200">
        <div className="flex h-[60px] items-center gap-3 px-3 sm:px-6 lg:px-8">
          <img src="/images/logo-bungadi.webp" alt="" width={36} height={36} className="size-9 rounded-[8px] ring-1 ring-emas/30" />
          <div className="leading-tight">
            <h1 className="text-[15px] font-semibold text-white">Dapur</h1>
            <p className="max-w-[160px] truncate text-xs text-kopi-300">{staff?.name ?? 'Dapur'}</p>
          </div>
          <div className="ml-auto flex items-center">
            <span className="hidden items-center gap-1.5 px-2 text-xs sm:inline-flex">
              <span className={cx('size-2 rounded-full', online ? 'bg-[#4ade80]' : 'bg-[#f87171]')} aria-hidden="true" />
              {online ? 'Online' : 'Offline'}
              <span className="ml-2 tabular-nums text-white">{formatTime(new Date(now).toISOString())}</span>
            </span>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className={headerBtn}
              aria-label={soundOn ? 'Matikan bunyi notifikasi' : 'Nyalakan bunyi notifikasi'}
              aria-pressed={soundOn}
            >
              {soundOn ? <Bell strokeWidth={1.75} className="size-[18px] text-emas" /> : <BellOff strokeWidth={1.75} className="size-[18px]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                logoutStaff();
                navigate('/masuk', { replace: true });
              }}
              className={headerBtn}
              aria-label="Keluar"
            >
              <LogOut strokeWidth={1.75} className="size-[18px]" />
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 py-5 sm:px-6 lg:px-8">
        {loading ? (
          <Loading text="Memuat antrean dapur…" />
        ) : (
          <>
            {/* Dua kolom setinggi layar, masing-masing scroll sendiri: antrean panjang tidak menggeser kolom lain */}
            <div className="grid gap-4 lg:h-[calc(100dvh-60px-40px)] lg:grid-cols-2">
              {COLUMNS.map((col) => {
                const info = ORDER_STATUS[col.status];
                const list = queue.filter((o) => o.status === col.status);
                const Icon = col.icon;
                return (
                  <section
                    key={col.status}
                    aria-label={col.title}
                    {...dropProps(col.status)}
                    className={cx(
                      'flex min-h-[320px] flex-col overflow-hidden rounded-[16px] transition-colors lg:min-h-0',
                      dragOver === col.status ? 'bg-kopi-200/70 outline-2 outline-dashed outline-kopi-400' : 'bg-(--staff-track)/70',
                    )}
                  >
                    <header className="flex items-center gap-3 border-b border-(--staff-line) px-4 py-3">
                      <span className={cx('size-3 rounded-full', info.dot)} aria-hidden="true" />
                      <div className="min-w-0 flex-1 leading-tight">
                        <h2 className="text-[20px] font-semibold text-kopi-950">{col.title}</h2>
                        <p className="text-[14px] text-kopi-600">{col.hint}</p>
                      </div>
                      <span className="grid h-10 min-w-10 place-items-center rounded-[10px] bg-white px-2 text-[20px] font-semibold tabular-nums text-kopi-950 shadow-[0_1px_2px_rgb(21_17_13/0.06)]">
                        {list.length}
                      </span>
                    </header>
                    <div className="flex-1 overflow-y-auto p-3">
                      {list.length === 0 ? (
                        <div className="grid h-full min-h-[200px] place-items-center text-center">
                          <div>
                            <Icon strokeWidth={1.5} className="mx-auto size-10 text-kopi-300" aria-hidden="true" />
                            <p className="mt-2 text-[14px] text-kopi-500">{col.empty}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="grid gap-3 2xl:grid-cols-2">
                          {list.map((o) => (
                            <KitchenCard key={o.id} order={o} now={now} col={col} onMove={(ord, st) => updateOrderStatus(ord.id, st)} />
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}
      </main>
    </>
  );
}
