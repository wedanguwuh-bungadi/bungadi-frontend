import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Plus, ShoppingBag, Users } from 'lucide-react';
import { GROUP_ORDER_ENABLED, createGroupOrder } from '../../lib/api';
import { useGroupOrder } from '../../lib/group';
import { useMenu } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { formatRupiah } from '../../utils/format';
import { cartLines } from '../../utils/order';
import { GroupCart } from './GroupPages';
import {
  EmptyState,
  Loading,
  MenuThumb,
  Stepper,
  btnPrimary,
  btnSecondary,
  cx,
  input,
} from '../../components/ui';

export default function CartPage() {
  const navigate = useNavigate();
  const {
    table,
    cart,
    itemNotes,
    setQty,
    setItemNote,
    customerName,
    setCustomerName,
  } = useSession();
  const { data: menu, loading } = useMenu();
  const [nameError, setNameError] = useState('');
  const nameRef = useRef(null);
  const location = useLocation();
  const { membership, group, me, loading: groupLoading } = useGroupOrder();
  const [groupBusy, setGroupBusy] = useState(false);
  const [groupError, setGroupError] = useState('');
  // Isolasi meja: grup hanya berlaku untuk meja yang sama dengan link undangannya
  const inGroup = Boolean(membership && membership.tableCode === table?.code);

  const lines = useMemo(() => (menu ? cartLines(menu, cart, itemNotes) : []), [menu, cart, itemNotes]);
  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);

  const proceedToPayment = (e) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setNameError('Isi nama pemesan dulu agar staf tahu pesanan milik siapa di meja.');
      nameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      nameRef.current?.focus({ preventScroll: true });
      return;
    }
    setNameError('');
    navigate('/pembayaran');
  };

  const startGroup = async () => {
    if (!customerName.trim()) {
      // Keranjang kosong tidak punya kolom nama: pakai pesan di kartu grup
      if (nameRef.current) {
        setNameError('Isi namamu dulu, nama ini yang dilihat teman satu grup.');
        nameRef.current.focus();
      } else {
        setGroupError('Pilih menu dulu dan isi namamu, baru buat group order.');
      }
      return;
    }
    setGroupBusy(true);
    setGroupError('');
    try {
      await createGroupOrder({ tableCode: table.code, hostName: customerName.trim() });
    } catch (err) {
      setGroupError(err.message);
    } finally {
      setGroupBusy(false);
    }
  };

  const startGroupCard = GROUP_ORDER_ENABLED && (
    <section aria-label="Group order" className="rounded-[10px] border border-dashed border-kopi-300 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-kopi-950">
        <Users strokeWidth={1.75} className="size-4 text-terakota-700" aria-hidden="true" />
        Datang rombongan?
      </p>
      <p className="mt-1 text-xs leading-relaxed text-kopi-600">
        Buat group order, bagikan linknya, lalu tiap teman memilih menu dari HP sendiri. Semua pilihan jadi satu pesanan dan satu pembayaran.
      </p>
      {groupError && (
        <p className="mt-2 text-xs font-semibold text-[#b42318]" role="alert">
          {groupError}
        </p>
      )}
      <button type="button" disabled={groupBusy} onClick={startGroup} className={cx(btnSecondary, 'mt-3 w-full')}>
        {groupBusy ? 'Membuat grup…' : 'Buat group order'}
      </button>
    </section>
  );

  if (loading || (inGroup && groupLoading)) return <Loading text="Memuat keranjang…" />;

  return (
    <div className="min-h-dvh pb-40 lg:pb-12">
      <header className="sticky top-0 z-20 border-b border-kopi-200/80 bg-kertas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3 sm:px-6 lg:px-10">
          <Link
            to="/menu"
            className="grid size-[44px] -ml-2 place-items-center rounded-[8px] text-kopi-700 hover:bg-kopi-50"
            aria-label="Kembali ke menu"
          >
            <ArrowLeft strokeWidth={1.75} className="size-5" />
          </Link>
          <div className="text-center">
            <h1 className="font-display text-[26px] leading-tight text-kopi-950">Pesananmu</h1>
            <p className="text-xs font-medium text-kopi-600">{table?.name}</p>
          </div>
          <span className="w-[44px]" aria-hidden="true" />
        </div>
      </header>

      {location.state?.notice && (
        <p className="mx-auto mt-4 max-w-[1040px] rounded-[8px] border border-[#f3d9b1] bg-[#fdf4e7] px-4 py-3 text-sm text-[#7a3d06]" role="status">
          {location.state.notice}
        </p>
      )}

      {inGroup && group && me ? (
        <GroupCart group={group} me={me} membership={membership} />
      ) : lines.length === 0 ? (
        <div className="mx-auto max-w-[680px] px-4 sm:px-6 lg:px-10">
          <EmptyState icon={ShoppingBag} title="Keranjang masih kosong">
            <p>Pilih wedang, jamu, atau makanan rumahan dulu sebelum lanjut ke pembayaran.</p>
            <Link to="/menu" className={cx(btnPrimary, 'mt-5')}>
              Lihat daftar menu
            </Link>
          </EmptyState>
          {startGroupCard && <div className="mx-auto max-w-[480px]">{startGroupCard}</div>}
        </div>
      ) : (
        <form onSubmit={proceedToPayment} noValidate className="mx-auto max-w-[1120px] px-4 pt-5 sm:px-6 md:pt-6 lg:px-10">
          {/* Penanda langkah 1 dari 2 */}
          <ol aria-label="Langkah pesan" className="mb-6 grid max-w-[480px] grid-cols-2 gap-3 text-xs font-semibold">
            <li className="border-t-2 border-terakota-700 pt-1.5 text-kopi-950">1. Cek pesanan</li>
            <li className="border-t-2 border-kopi-200 pt-1.5 text-kopi-500">2. Cara bayar</li>
          </ol>

          <div className="lg:grid lg:grid-cols-[1fr_360px] lg:items-start lg:gap-8">
            {/* Kolom kiri: Nama pemesan & daftar item */}
            <div className="min-w-0">
              <div
                className={cx(
                  'mb-6 transition-colors',
                  nameError && 'rounded-[8px] bg-[#fdf1f0]/75 p-3 ring-2 ring-[#b42318]/15',
                )}
              >
                <label htmlFor="customer-name" className="block text-[14px] font-semibold text-kopi-950">
                  Nama pemesan <span className="text-[#b42318]">*</span>
                </label>
                <p className="mt-0.5 text-xs text-kopi-600">
                  Supaya kasir mudah memanggilmu saat pesanan siap.
                </p>
                <input
                  ref={nameRef}
                  id="customer-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="Contoh: Rina atau Rombongan Pak Hadi"
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? 'customer-name-error' : undefined}
                  className={cx(
                    input,
                    'mt-2.5',
                    nameError && 'border-[#b42318] bg-white focus:border-[#b42318]',
                  )}
                />
                {nameError && (
                  <p
                    id="customer-name-error"
                    className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[#b42318]"
                    role="alert"
                  >
                    <AlertCircle strokeWidth={2} className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>{nameError}</span>
                  </p>
                )}
              </div>

              <ul className="divide-y divide-kopi-100 border-y border-kopi-200">
                {lines.map((line) => (
                  <li key={line.key} className="py-4">
                    <div className="flex items-start gap-3">
                      <MenuThumb item={line.item} className="size-[60px]" width={60} height={60} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold leading-snug text-kopi-950">{line.name}</p>
                        {line.choice && <p className="text-xs font-medium text-kopi-600">{line.choice}</p>}
                        <p className="mt-1 text-[14px] font-semibold tabular-nums text-terakota-700">
                          {formatRupiah(line.price * line.qty)}
                        </p>
                      </div>
                      <Stepper value={line.qty} onChange={(next) => setQty(line.key, next)} />
                    </div>

                    {/* Catatan per porsi tetap terbawa dari detail hidangan & bisa disunting masing-masing */}
                    <div className="mt-2.5 space-y-1.5">
                      {line.notes.map((portionNote, idx) => (
                        <div key={idx} className={line.qty > 1 ? 'flex items-center gap-2' : undefined}>
                          {line.qty > 1 && (
                            <label htmlFor={`note-${line.key}-${idx}`} className="w-[52px] shrink-0 text-[11.5px] font-semibold text-kopi-600">
                              Porsi {idx + 1}
                            </label>
                          )}
                          <label htmlFor={`note-${line.key}-${idx}`} className="sr-only">
                            Catatan untuk {line.name} porsi {idx + 1}
                          </label>
                          <input
                            id={`note-${line.key}-${idx}`}
                            type="text"
                            value={portionNote}
                            onChange={(e) => setItemNote(line.key, e.target.value, idx)}
                            placeholder={
                              line.qty > 1
                                ? `Catatan porsi ${idx + 1} (mis. gula dipisah)`
                                : 'Catatan hidangan ini (mis. gula dipisah)'
                            }
                            className="w-full rounded-[6px] border border-kopi-200 bg-kopi-50/60 px-3 min-h-[40px] text-xs text-kopi-900 placeholder:text-kopi-500 focus:border-terakota-700 focus:bg-kertas"
                          />
                        </div>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>

              <Link
                to="/menu"
                className={cx(btnSecondary, 'mt-3 w-full rounded-[6px] border-dashed bg-transparent text-[13px]')}
              >
                <Plus strokeWidth={1.75} className="size-4 text-terakota-700" aria-hidden="true" />
                Tambah menu lain
              </Link>
              {startGroupCard && <div className="mt-6">{startGroupCard}</div>}
            </div>

            {/* Kolom kanan (laptop): Ringkasan + CTA */}
            <aside className="mt-6 space-y-4 lg:sticky lg:top-[84px] lg:mt-0">
              <div className="hidden rounded-[10px] border border-kopi-200 bg-kopi-50/60 p-5 lg:block">
                <p className="text-xs font-semibold uppercase tracking-wide text-kopi-600">Ringkasan pesananmu</p>
                <div className="mt-3 flex items-baseline justify-between border-b border-kopi-200 pb-3">
                  <span className="text-sm text-kopi-700">Total ({count} item)</span>
                  <span className="text-[22px] font-bold tabular-nums text-kopi-950">{formatRupiah(total)}</span>
                </div>
                {nameError && (
                  <p className="mt-3 flex items-center gap-1.5 rounded-[6px] bg-[#fdf1f0] px-3 py-2 text-xs font-semibold text-[#b42318]">
                    <AlertCircle strokeWidth={2} className="size-3.5 shrink-0" aria-hidden="true" />
                    Isi nama pemesan dulu untuk lanjut.
                  </p>
                )}
                <button type="submit" className={cx(btnPrimary, 'mt-4 min-h-[52px] w-full')}>
                  Lanjut ke cara bayar
                </button>
              </div>
            </aside>
          </div>

          {/* Bilah bawah khusus HP & tablet (< lg) */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-kopi-200 bg-kertas/95 px-4 py-3.5 backdrop-blur-sm lg:hidden">
            <div className="mx-auto max-w-[1040px]">
              {nameError && (
                <p className="mb-2 flex items-center gap-1.5 rounded-[6px] bg-[#fdf1f0] px-3 py-1.5 text-xs font-semibold text-[#b42318]">
                  <AlertCircle strokeWidth={2} className="size-3.5 shrink-0" aria-hidden="true" />
                  Isi nama pemesan dulu untuk lanjut.
                </p>
              )}
              <div className="mb-2.5 flex items-baseline justify-between">
                <span className="text-xs font-medium text-kopi-600">Total ({count} item)</span>
                <span className="text-[20px] font-bold tabular-nums text-kopi-950">{formatRupiah(total)}</span>
              </div>
              <button type="submit" className={cx(btnPrimary, 'min-h-[52px] w-full')}>
                Lanjut ke cara bayar
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
