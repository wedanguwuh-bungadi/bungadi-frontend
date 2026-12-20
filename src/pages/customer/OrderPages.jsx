import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { setPaymentStatus } from '../../lib/api';
import { useGroupOrder } from '../../lib/group';
import { useOrder, useOrders } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { site } from '../../data/site';
import { formatRupiah, formatTime } from '../../utils/format';
import {
  ORDER_STATUS,
  STATUS_FLOW,
  lineName,
  payDeadline,
  paymentMethodLabel,
} from '../../utils/order';
import {
  EmptyState,
  Loading,
  OrdersSkeleton,
  PaymentBadge,
  StatusBadge,
  btnPrimary,
  btnSecondary,
  cx,
} from '../../components/ui';

const QRIS_WINDOW_MS = 15 * 60 * 1000;

function QrisPaymentCard({ order }) {
  const deadline = new Date(order.createdAt).getTime() + QRIS_WINDOW_MS;
  const [remainingMs, setRemainingMs] = useState(() => Math.max(0, deadline - Date.now()));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const tick = () => setRemainingMs(Math.max(0, deadline - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  const mins = Math.floor(remainingMs / 60000);
  const secs = Math.floor((remainingMs % 60000) / 1000);
  const expired = remainingMs <= 0;

  const qrisPayload = `00020101021226590014ID.CO.QRIS.WWW0215${site.payment.qris.nmid}52045812530336054${String(order.total).length.toString().padStart(2, '0')}${order.total}5802ID5921WEDANG UWUH BU NGADI6011GUNUNGKIDUL62120508${order.code}`;

  const requestVerification = async () => {
    setBusy(true);
    setError('');
    try {
      // shortcut: mock gateway — QRIS dianggap lunas begitu pelanggan konfirmasi; ganti dengan webhook Midtrans/Xendit saat ada backend
      await setPaymentStatus(order.id, 'lunas');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const switchToCashier = async () => {
    setBusy(true);
    setError('');
    try {
      await setPaymentStatus(order.id, 'belum_bayar', { paymentMethod: 'kasir' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[8px] border border-kopi-200 bg-kertas p-5">
      <div className="flex items-center justify-between gap-2 border-b border-kopi-100 pb-3">
        <div>
          <p className="text-xs font-semibold text-terakota-700">{site.payment.qris.standard}</p>
          <p className="font-display text-[22px] leading-tight text-kopi-950">
            {site.payment.qris.merchantName}
          </p>
        </div>
        <span
          className={cx(
            'inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1 text-xs font-semibold tabular-nums',
            expired ? 'bg-[#fdf1f0] text-[#b42318]' : 'bg-kertas-tua text-kopi-800',
          )}
        >
          <Clock strokeWidth={1.75} className="size-3.5" aria-hidden="true" />
          {expired ? 'Waktu habis' : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`}
        </span>
      </div>

      {!expired ? (
        <>
          {!import.meta.env.VITE_API_URL ? (
            <div className="mt-4 flex flex-col items-center rounded-[6px] border border-kopi-200 bg-white p-4">
              <QRCodeSVG value={qrisPayload} size={184} fgColor="#15110d" level="M" />
              <p className="mt-2.5 text-xs text-kopi-600">NMID {site.payment.qris.nmid}</p>
            </div>
          ) : order.paymentUrl ? (
            <a href={order.paymentUrl} target="_blank" rel="noopener" className={cx(btnPrimary, 'mt-4 w-full')}>
              <QrCode strokeWidth={1.75} className="size-4" aria-hidden="true" />
              Buka kode QRIS (Midtrans)
            </a>
          ) : (
            <p className="mt-4 rounded-[6px] bg-kertas-tua p-3 text-sm leading-relaxed text-kopi-700">
              Pembayaran QRIS online belum bisa dibuka sekarang. Ganti ke Bayar di Kasir, pesananmu tetap tercatat.
            </p>
          )}

          <div className="mt-4 flex items-baseline justify-between border-y border-kopi-200 py-2.5">
            <span className="text-xs font-medium text-kopi-600">Total transfer</span>
            <span className="text-[20px] font-bold tabular-nums text-kopi-950">
              {formatRupiah(order.total)}
            </span>
          </div>

          <ol className="mt-3.5 space-y-1.5 text-xs leading-relaxed text-kopi-700">
            <li>1. Buka mobile banking atau e-wallet, lalu scan kode QRIS di atas.</li>
            <li>2. Pastikan nama penerima <strong>{site.payment.qris.merchantName}</strong> dan nominal pas.</li>
            <li>3. Setelah selesai, ketuk tombol di bawah supaya pesanan mulai dibuat.</li>
          </ol>

          {error && (
            <p className="mt-3 text-xs font-medium text-[#b42318]" role="alert">
              {error}
            </p>
          )}

          <div className="mt-4 space-y-2">
            <button type="button" disabled={busy} onClick={requestVerification} className={cx(btnPrimary, 'w-full')}>
              <QrCode strokeWidth={1.75} className="size-4" aria-hidden="true" />
              {busy ? 'Memeriksa pembayaran…' : 'Saya sudah bayar'}
            </button>
            <button type="button" disabled={busy} onClick={switchToCashier} className={cx(btnSecondary, 'w-full text-xs')}>
              Ganti ke Bayar di Kasir saja
            </button>
          </div>
        </>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-sm leading-relaxed text-kopi-700">
            Waktu QRIS sudah habis, tapi pesananmu tetap tercatat. Bayar di kasir sebelum pukul {formatTime(payDeadline(order))} dengan menyebut kode <strong>{order.code}</strong>. Lewat dari itu, pesanan batal otomatis.
          </p>
          <button type="button" disabled={busy} onClick={switchToCashier} className={cx(btnPrimary, 'w-full')}>
            Lanjutkan dengan Bayar di Kasir
          </button>
        </div>
      )}
    </section>
  );
}

// Halaman status pesanan pelanggan (/pesanan/:id) — ter-update otomatis saat kasir ubah status
export function OrderStatusPage() {
  const { id } = useParams();
  const { data: order, loading, error, reload } = useOrder(id);

  if (loading) return <Loading text="Memuat status pesanan…" />;

  if (error || !order) {
    return (
      <div className="px-4 py-10">
        <EmptyState icon={ClipboardList} title="Pesanan tidak ditemukan">
          <p>{error || 'Pesanan ini mungkin sudah direset atau tautannya tidak valid.'}</p>
          <div className="mt-5 flex justify-center gap-2">
            <button type="button" onClick={reload} className={btnSecondary}>
              <RefreshCw strokeWidth={1.75} className="size-4" aria-hidden="true" /> Muat ulang
            </button>
            <Link to="/menu" className={btnPrimary}>
              Kembali ke menu
            </Link>
          </div>
        </EmptyState>
      </div>
    );
  }

  const currentIdx = STATUS_FLOW.indexOf(order.status);
  const statusInfo = ORDER_STATUS[order.status] ?? ORDER_STATUS.diterima;

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-20 border-b border-kopi-200/80 bg-kertas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
          <Link
            to="/pesanan"
            className="grid size-[44px] -ml-2 place-items-center rounded-[8px] text-kopi-700 hover:bg-kopi-50"
            aria-label="Ke daftar pesanan saya"
          >
            <ArrowLeft strokeWidth={1.75} className="size-5" />
          </Link>
          <h1 className="font-display text-[24px] leading-tight text-kopi-950">Status pesanan</h1>
          <span className="w-[44px]" aria-hidden="true" />
        </div>
      </header>

      <div className="mx-auto max-w-[1120px] space-y-4 px-4 pt-5 sm:px-6 md:pt-6 lg:grid lg:grid-cols-[1fr_380px] lg:items-start lg:gap-8 lg:space-y-0 lg:px-10">
        {/* Kolom kiri: Status live & pembayaran */}
        <div className="space-y-4">
          <section aria-live="polite">
            <div className="overflow-hidden rounded-[10px] bg-kertas ring-1 ring-kopi-200">
              <div className="bg-kopi-950 px-5 py-5 text-white">
                <p className="text-xs text-white/65">
                  {order.customerName ? `Untuk ${order.customerName}, ` : ''}
                  {order.tableName}, {formatTime(order.createdAt)}
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <p className="font-display text-[38px] leading-none">{order.code}</p>
                  <StatusBadge status={order.status} />
                </div>
              </div>
              <div className="p-5">
                <p className="text-sm leading-relaxed text-kopi-700">
                  {statusInfo.customerText}
                </p>

                {/* Jejak status langkah demi langkah */}
                {order.status !== 'dibatalkan' && (
                  <ol className="relative mt-4 ml-[5px] space-y-3 border-l-2 border-dotted border-kopi-300 pl-5">
                    {STATUS_FLOW.map((step, i) => {
                      const done = i < currentIdx || order.status === 'selesai';
                      const current = i === currentIdx && order.status !== 'selesai';
                      const hist = order.statusHistory?.find((h) => h.status === step);
                      return (
                        <li key={step} className="relative flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={cx(
                              'absolute -left-[27px] size-3 rounded-full border-2',
                              done
                                ? 'border-terakota-700 bg-terakota-700'
                                : current
                                  ? 'border-terakota-700 bg-kertas ring-4 ring-terakota-700/15'
                                  : 'border-kopi-300 bg-kertas',
                            )}
                          />
                          <div className="flex flex-1 items-baseline justify-between gap-2">
                            <span
                              className={cx(
                                'text-sm',
                                done || current ? 'font-semibold text-kopi-950' : 'text-kopi-500',
                              )}
                            >
                              {ORDER_STATUS[step].label}
                            </span>
                            {hist && (
                              <span className="text-xs tabular-nums text-kopi-600">{formatTime(hist.at)}</span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          </section>

          {/* Status pembayaran jujur */}
          {order.status !== 'dibatalkan' &&
            order.paymentMethod === 'qris' &&
            order.paymentStatus === 'belum_bayar' && <QrisPaymentCard order={order} />}

          {order.status !== 'dibatalkan' && order.paymentMethod === 'kasir' && order.paymentStatus === 'belum_bayar' && (
            <section className="rounded-[8px] border border-[#f2d6b0] bg-[#fdf4e7] p-4 text-sm text-[#7c3c09]">
              <p className="font-semibold">Bayar dulu di kasir, ya</p>
              <p className="mt-1 text-[13px] leading-relaxed">
                Sebut kode <strong>{order.code}</strong> dan bayar {formatRupiah(order.total)}. Pesanan mulai dibuat setelah lunas, dan batal otomatis kalau belum dibayar sampai pukul {formatTime(payDeadline(order))}.
              </p>
            </section>
          )}

          {order.status !== 'dibatalkan' && order.paymentStatus === 'menunggu_verifikasi' && (
            <section className="rounded-[8px] border border-[#f2d6b0] bg-[#fdf4e7] p-4 text-sm text-[#7c3c09]">
              <p className="font-semibold">Menunggu konfirmasi kasir</p>
              <p className="mt-1 text-xs leading-relaxed">
                Kasir sedang mengecek transfer QRIS-mu. Pesanan mulai dibuat setelah lunas, halaman ini ikut berubah sendiri.
              </p>
            </section>
          )}

          {order.status !== 'dibatalkan' && order.paymentStatus === 'lunas' && (
            <section className="flex items-start gap-3 rounded-[8px] border border-[#c2e4cc] bg-[#edf7f0] p-4 text-[#166534]">
              <CheckCircle2 strokeWidth={1.75} className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">Pembayaran lunas</p>
                <p className="mt-0.5 text-xs">
                  {paymentMethodLabel(order)}. Terima kasih sudah mampir.
                </p>
              </div>
            </section>
          )}
        </div>

        {/* Kolom kanan: Rincian hidangan & tombol pesan lagi */}
        <aside className="space-y-4 lg:sticky lg:top-[84px]">
          <section className="border-y border-kopi-200 py-4 lg:rounded-[10px] lg:border lg:bg-kopi-50/50 lg:p-5">
            <h2 className="text-sm font-semibold text-kopi-950">Rincian pesanan</h2>
            <ul className="mt-2 divide-y divide-kopi-100 text-sm">
              {order.items.map((it, idx) => (
                <li key={`${it.menuId}-${it.choiceId}-${idx}`} className="py-2.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-kopi-800">
                      <strong className="font-semibold text-kopi-950">{it.qty}×</strong> {lineName(it)}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-kopi-900">
                      {formatRupiah(it.price * it.qty)}
                    </span>
                  </div>
                  {it.note && <p className="mt-0.5 text-xs text-terakota-700">Catatan: {it.note}</p>}
                </li>
              ))}
            </ul>

            <div className="mt-3 flex items-center justify-between border-t border-kopi-200 pt-3.5">
              <span className="text-sm font-semibold text-kopi-900">Total</span>
              <span className="text-[18px] font-bold tabular-nums text-kopi-950">
                {formatRupiah(order.total)}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <PaymentBadge status={order.paymentStatus} />
              <span className="font-medium text-kopi-700">
                {paymentMethodLabel(order)}
              </span>
            </div>
          </section>

          <Link to="/menu" className={cx(btnSecondary, 'w-full')}>
            Pesan menu lain
          </Link>
        </aside>
      </div>
    </div>
  );
}

// Daftar pesanan dari perangkat pelanggan ini & group order miliknya (/pesanan)
export function MyOrdersPage() {
  const { myOrderIds } = useSession();
  const { group } = useGroupOrder();
  const { data: orders, loading } = useOrders();

  const groupOrderId = group?.order_id ?? null;
  const mine = (orders ?? [])
    .filter((o) => myOrderIds.includes(o.id) || (groupOrderId && o.id === groupOrderId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-20 border-b border-kopi-200/80 bg-kertas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
          <Link
            to="/menu"
            className="grid size-[44px] -ml-2 place-items-center rounded-[8px] text-kopi-700 hover:bg-kopi-50"
            aria-label="Kembali ke menu"
          >
            <ArrowLeft strokeWidth={1.75} className="size-5" />
          </Link>
          <h1 className="font-display text-[24px] leading-tight text-kopi-950">Pesanan saya</h1>
          <span className="w-[44px]" aria-hidden="true" />
        </div>
      </header>

      {loading ? (
        <OrdersSkeleton />
      ) : mine.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Belum ada pesanan">
          <p>Pesanan yang kamu kirim dari meja ini akan tampil di sini dan ter-update otomatis.</p>
          <Link to="/menu" className={cx(btnPrimary, 'mt-5')}>
            Lihat daftar menu
          </Link>
        </EmptyState>
      ) : (
        <div className="mx-auto max-w-[1120px] px-4 pt-5 sm:px-6 md:pt-6 lg:px-10">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((o) => (
              <li key={o.id}>
                <Link
                  to={`/pesanan/${o.id}`}
                  className="block rounded-[8px] border border-kopi-200 bg-kertas p-4 transition-colors hover:border-kopi-400"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[15px] font-semibold text-kopi-950">
                        {o.code}, {o.tableName}
                      </p>
                      <p className="mt-0.5 text-xs text-kopi-600">
                        {o.customerName || 'Pelanggan'}, {formatTime(o.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-kopi-200 pt-2.5 text-sm">
                    <PaymentBadge status={o.paymentStatus} />
                    <span className="font-bold tabular-nums text-kopi-950">{formatRupiah(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
