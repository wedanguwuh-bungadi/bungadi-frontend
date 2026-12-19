import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, QrCode, ShieldCheck, WifiOff } from 'lucide-react';
import { checkoutGroupOrder, clearGroupMembership, createOrder } from '../../lib/api';
import { useGroupOrder } from '../../lib/group';
import { useMenu, useOnline } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { formatRupiah } from '../../utils/format';
import { PAYMENT_METHODS, cartLines, expandOrderItems, lineName } from '../../utils/order';
import { Loading, btnPrimary, cx } from '../../components/ui';

const OPTIONS = [
  {
    ...PAYMENT_METHODS.kasir,
    icon: Banknote,
    note: 'Bayar tunai atau QRIS di kasir. Pesanan mulai dibuat setelah lunas.',
  },
  {
    ...PAYMENT_METHODS.qris,
    icon: QrCode,
    note: 'Kode QRIS muncul setelah pesanan terkirim. Pesanan mulai dibuat setelah lunas.',
  },
];

export default function PaymentPage() {
  const navigate = useNavigate();
  const online = useOnline();
  const {
    table,
    cart,
    itemNotes,
    customerName,
    clearCart,
    addMyOrder,
  } = useSession();
  const { data: menu, loading } = useMenu();

  const [method, setMethod] = useState('kasir');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { membership, group, loading: groupLoading } = useGroupOrder();
  const inGroup = Boolean(membership && membership.tableCode === table?.code);

  const cartOnly = useMemo(() => (menu ? cartLines(menu, cart, itemNotes) : []), [menu, cart, itemNotes]);
  // Group order: rincian = pilihan semua anggota dari server
  const lines = useMemo(
    () =>
      inGroup && group
        ? group.members.flatMap((m) =>
            m.items.map((it) => ({
              key: it.id,
              name: `${it.menu_name} · ${m.name}`,
              choice: it.variant_name,
              qty: it.quantity,
              price: it.unit_price,
              note: it.note ?? '',
            })),
          )
        : cartOnly,
    [inGroup, group, cartOnly],
  );
  const total = inGroup && group ? group.total_amount : lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);

  if (loading || (inGroup && groupLoading)) return <Loading text="Menyiapkan pembayaran…" />;
  // Hanya pembuat grup yang boleh checkout, dan hanya saat semua anggota sudah selesai memesan
  if (inGroup && !submitting && (!membership.isHost || !group?.can_checkout)) return <Navigate to="/keranjang" replace />;
  // Saat kirim, clearCart() mengosongkan keranjang sebelum pindah ke /pesanan/:id; jangan dilempar ke /keranjang
  if (lines.length === 0 && !submitting) return <Navigate to="/keranjang" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!online) {
      setError('Sinyal terputus, pesanan belum terkirim. Tunggu sinyal kembali lalu kirim ulang.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      if (inGroup) {
        const order = await checkoutGroupOrder({ paymentMethod: method, customerName: customerName.trim() });
        clearGroupMembership();
        addMyOrder(order.id);
        clearCart();
        navigate(`/pesanan/${order.id}`, { replace: true });
        return;
      }
      const order = await createOrder({
        tableCode: table.code,
        customerName: customerName.trim(),
        paymentMethod: method,
        paymentStatus: 'belum_bayar',
        items: expandOrderItems(lines).map((l) => ({
          menuId: l.menuId,
          choiceId: l.choiceId,
          qty: l.qty,
          note: l.note,
        })),
      });
      addMyOrder(order.id);
      clearCart();
      navigate(`/pesanan/${order.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Gagal mengirim pesanan. Coba lagi sebentar.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh pb-36 lg:pb-12">
      <header className="sticky top-0 z-20 border-b border-kopi-200/80 bg-kertas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
          <Link
            to="/keranjang"
            className="grid size-[44px] -ml-2 place-items-center rounded-[8px] text-kopi-700 hover:bg-kopi-50"
            aria-label="Kembali ke keranjang"
          >
            <ArrowLeft strokeWidth={1.75} className="size-5" />
          </Link>
          <div className="text-center">
            <h1 className="font-display text-[26px] leading-tight text-kopi-950">Cara bayar</h1>
            <p className="text-xs font-medium text-kopi-600">{table?.name}</p>
          </div>
          <span className="w-[44px]" aria-hidden="true" />
        </div>
      </header>

      <form onSubmit={handleSubmit} className="mx-auto max-w-[1120px] px-4 pt-5 sm:px-6 md:pt-6 lg:px-10">
        <ol aria-label="Langkah pesan" className="mb-6 grid max-w-[480px] grid-cols-2 gap-3 text-xs font-semibold">
          <li className="border-t-2 border-kopi-950 pt-1.5 text-kopi-600">1. Cek pesanan</li>
          <li className="border-t-2 border-terakota-700 pt-1.5 text-kopi-950">2. Cara bayar</li>
        </ol>

        <div className="lg:grid lg:grid-cols-[1fr_360px] lg:items-start lg:gap-8">
          {/* Kolom kiri: Pilihan cara bayar */}
          <div className="min-w-0">
            {/* Ringkasan ringkas di HP/tablet */}
            <section className="mb-6 border-y border-kopi-200 py-4 lg:hidden">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-kopi-600">
                    {table?.name}, {count} item
                  </p>
                  {customerName && (
                    <p className="mt-0.5 text-xs font-semibold text-kopi-900">Atas nama: {customerName}</p>
                  )}
                </div>
                <p className="text-[20px] font-bold tabular-nums text-terakota-800">{formatRupiah(total)}</p>
              </div>

              <details className="mt-3 border-t border-kopi-200 pt-2.5">
                <summary className="inline-flex min-h-[36px] cursor-pointer items-center text-xs font-semibold text-kopi-700 hover:text-terakota-700">
                  Lihat rincian {count} item
                </summary>
                <ul className="mt-2 space-y-1.5 text-xs text-kopi-700">
                  {lines.map((l) => (
                    <li key={l.key} className="flex justify-between gap-2">
                      <span>
                        {l.qty}× {lineName(l)}
                        {l.note ? ` (${l.note})` : ''}
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-kopi-900">
                        {formatRupiah(l.price * l.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </section>

            {/* 2 opsi pembayaran bersih dengan radio HTML native */}
            <fieldset className="space-y-3">
              <legend className="mb-2 text-[15px] font-semibold text-kopi-950">Cara membayar</legend>

              {OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={cx(
                      'flex cursor-pointer items-start gap-3.5 rounded-[8px] border p-4 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-terakota-700',
                      active
                        ? 'border-terakota-700 bg-terakota-50/80 ring-1 ring-terakota-700/20'
                        : 'border-kopi-200 bg-kertas hover:border-kopi-300',
                    )}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.id}
                      checked={active}
                      onChange={() => setMethod(opt.id)}
                      className="mt-1 size-5 shrink-0 accent-[#8e1f24]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Icon strokeWidth={1.75} className={cx('size-[18px]', active ? 'text-terakota-700' : 'text-kopi-500')} aria-hidden="true" />
                        <span className="text-[15px] font-semibold text-kopi-950">{opt.label}</span>
                      </div>
                      <p className="mt-2 text-[13px] leading-relaxed text-kopi-700">{opt.note}</p>
                    </div>
                  </label>
                );
              })}
            </fieldset>

            <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-kopi-600">
              <ShieldCheck strokeWidth={1.75} className="mt-0.5 size-4 shrink-0 text-kopi-500" aria-hidden="true" />
              Tanpa biaya tambahan. Pembayaran langsung tercatat di kasir kedai.
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-[8px] border border-[#f5c7c2] bg-[#fdf1f0] p-3.5 text-sm text-[#b42318]" role="alert">
                {!online && <WifiOff strokeWidth={1.75} className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
                <p>{error}</p>
              </div>
            )}
          </div>

          {/* Kolom kanan (laptop): Rincian pesanan + tombol kirim */}
          <aside className="hidden rounded-[10px] border border-kopi-200 bg-kopi-50/60 p-5 lg:sticky lg:top-[84px] lg:block">
            <div className="border-b border-kopi-200 pb-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-kopi-600">Ringkasan pesanan</p>
              <p className="mt-1 text-sm font-semibold text-kopi-950">
                {table?.name} · {count} item
              </p>
              {customerName && <p className="text-xs text-kopi-600">Atas nama: {customerName}</p>}
            </div>

            <ul className="mt-3 max-h-[260px] space-y-2 overflow-y-auto text-xs text-kopi-700">
              {lines.map((l) => (
                <li key={l.key} className="flex justify-between gap-2">
                  <span>
                    <strong className="text-kopi-950">{l.qty}×</strong> {lineName(l)}
                    {l.note ? ` (${l.note})` : ''}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-kopi-900">
                    {formatRupiah(l.price * l.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-kopi-200 pt-3">
              <p className="text-xs font-medium text-kopi-600">
                {method === 'qris' ? 'Bayar lewat QRIS Kedai' : 'Bayar di Kasir'}
              </p>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-kopi-900">Total</span>
                <span className="text-[22px] font-bold tabular-nums text-terakota-800">{formatRupiah(total)}</span>
              </div>
            </div>

            <button type="submit" disabled={submitting || !online} className={cx(btnPrimary, 'mt-4 min-h-[52px] w-full')}>
              {submitting
                ? 'Mengirim pesanan…'
                : method === 'qris'
                  ? 'Kirim & tampilkan QRIS'
                  : 'Kirim pesanan'}
            </button>
          </aside>
        </div>

        {/* CTA bawah khusus HP & tablet (< lg) */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-kopi-200 bg-kertas/95 px-4 py-3.5 backdrop-blur-sm lg:hidden">
          <div className="mx-auto max-w-[1040px]">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-xs font-medium text-kopi-600">
                {method === 'qris' ? 'Bayar lewat QRIS Kedai' : 'Bayar di Kasir'}
              </span>
              <span className="text-[17px] font-bold tabular-nums text-kopi-950">{formatRupiah(total)}</span>
            </div>
            <button type="submit" disabled={submitting || !online} className={cx(btnPrimary, 'min-h-[52px] w-full')}>
              {submitting
                ? 'Mengirim pesanan…'
                : method === 'qris'
                  ? 'Kirim & tampilkan QRIS'
                  : 'Kirim pesanan'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
