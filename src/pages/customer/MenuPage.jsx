import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  MessageCircle,
  Plus,
  QrCode,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { categories } from '../../data/menu';
import { useBestSellers, useMenu } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { formatRupiah } from '../../utils/format';
import { FAB_DRAG_THRESHOLD, FAB_EDGE, FAB_SIZE, FAB_TOP, clampFab, snapFab } from '../../utils/floating';
import { cartKey, cartLines, priceRange } from '../../utils/order';
import {
  EmptyState,
  Loading,
  MenuThumb,
  Sheet,
  Stepper,
  btnPrimary,
  btnSecondary,
  cx,
  input,
} from '../../components/ui';
import AssistantSheet from '../../components/AssistantSheet';

function DishDetailSheet({ item, onClose, canOrder }) {
  const { addItems } = useSession();
  const [choiceId, setChoiceId] = useState(item?.option?.choices[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [itemNote, setItemNote] = useState('');

  useEffect(() => {
    if (item) {
      setChoiceId(item.option?.choices[0]?.id ?? null);
      setQty(1);
      setItemNote('');
    }
  }, [item]);

  if (!item) return null;

  const activeChoice = item.option?.choices.find((c) => c.id === choiceId);
  const unitPrice = activeChoice?.price ?? item.price;

  const handleAdd = () => {
    addItems([
      {
        key: cartKey(item.id, choiceId),
        qty,
        note: itemNote.trim(),
      },
    ]);
    onClose();
  };

  return (
    <Sheet
      open={Boolean(item)}
      onClose={onClose}
      title={item.name}
      subtitle={formatRupiah(unitPrice)}
      footer={
        canOrder ? (
          <div className="flex items-center gap-3">
            <Stepper value={qty} onChange={(next) => setQty(Math.max(1, next))} />
            <button type="button" onClick={handleAdd} className={cx(btnPrimary, 'flex-1')}>
              Tambah · {formatRupiah(unitPrice * qty)}
            </button>
          </div>
        ) : (
          <Link to="/pesan" onClick={onClose} className={cx(btnPrimary, 'w-full')}>
            <QrCode strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Pesan dari meja
          </Link>
        )
      }
    >
      <img
        src={item.image}
        alt={item.name}
        width={640}
        height={420}
        className="h-[240px] w-full rounded-[4px] bg-kopi-100 object-cover"
      />

      <p className="mt-4 text-[14px] leading-relaxed text-kopi-700">
        {item.longDescription || item.description}
      </p>

      {item.option && (
        <div className="mt-5">
          <p className="text-[14px] font-semibold text-kopi-900">{item.option.label}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {item.option.choices.map((c) => {
              const active = choiceId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setChoiceId(c.id)}
                  className={cx(
                    'min-h-[44px] rounded-[6px] border px-4 text-[14px] font-semibold transition-colors',
                    active
                      ? 'border-terakota-700 bg-terakota-50 text-terakota-800'
                      : 'border-kopi-200 bg-kertas text-kopi-800 hover:bg-kopi-100',
                  )}
                >
                  {c.name}
                  {c.price && c.price !== item.price ? ` · ${formatRupiah(c.price)}` : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {canOrder && (
        <div className="mt-5">
          <label htmlFor="dish-note" className="block text-[14px] font-semibold text-kopi-900">
            Catatan dapur (opsional)
          </label>
          <input
            id="dish-note"
            type="text"
            value={itemNote}
            onChange={(e) => setItemNote(e.target.value)}
            placeholder="Contoh: gula dipisah, tidak terlalu manis, tanpa es"
            className={cx(input, 'mt-1.5')}
          />
        </div>
      )}
    </Sheet>
  );
}

function MenuRowAction({ item, cart, onOpenDetail, canOrder }) {
  const { setQty } = useSession();

  if (!item.available) {
    return (
      <span className="inline-flex min-h-[36px] items-center rounded-[6px] bg-kopi-100 px-3 text-xs font-semibold text-kopi-600">
        Habis
      </span>
    );
  }

  if (!canOrder) {
    return (
      <button
        type="button"
        onClick={() => onOpenDetail(item)}
        className="inline-flex min-h-[44px] items-center rounded-[6px] border border-kopi-200 bg-kertas px-3.5 text-xs font-semibold text-kopi-800 hover:bg-kopi-50"
      >
        Detail
      </button>
    );
  }

  // Hitung varian apa saja dari menu ini yang sudah masuk keranjang
  const entries = Object.entries(cart).filter(([k, q]) => q > 0 && (k === item.id || k.startsWith(`${item.id}:`)));
  const totalQty = entries.reduce((sum, [, q]) => sum + q, 0);

  if (totalQty === 0) {
    return (
      <button
        type="button"
        onClick={() => (item.option ? onOpenDetail(item) : setQty(cartKey(item.id), 1))}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-kopi-200 bg-kertas px-3.5 text-[13px] font-semibold text-kopi-900 transition-colors hover:border-terakota-400 hover:bg-terakota-50"
      >
        <Plus strokeWidth={1.75} className="size-4 text-terakota-700" aria-hidden="true" />
        Tambah
      </button>
    );
  }

  // Jika item punya pilihan (mis. Panas & Es keduanya di keranjang), buka detail agar tidak merusak jumlah varian lain
  if (item.option && entries.length > 1) {
    return (
      <button
        type="button"
        onClick={() => onOpenDetail(item)}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] bg-terakota-700 px-3.5 text-[13px] font-semibold text-kertas hover:bg-terakota-800"
      >
        {totalQty} di keranjang · +
      </button>
    );
  }

  const singleKey = entries[0][0];
  return <Stepper value={entries[0][1]} onChange={(next) => setQty(singleKey, next)} />;
}

function readBounds(el) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 844;
  const rect = el?.getBoundingClientRect();
  if (!rect || rect.width <= 0) {
    return { left: 0, width: vw, top: FAB_TOP, height: vh };
  }
  return {
    left: Math.round(rect.left),
    width: Math.round(rect.width),
    top: Math.max(FAB_TOP, Math.round(rect.top) + 80),
    height: vh,
  };
}

function FloatingAssistantButton({ onOpen, hasCart, hidden, containerRef }) {
  const [pos, setPos] = useState(() => {
    const bounds = readBounds(null);
    // Mulai di kiri: sisi kanan berisi tombol Tambah tiap menu
    return snapFab(bounds.left, Math.round(bounds.height * 0.72), bounds, hasCart);
  });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  useLayoutEffect(() => {
    const sync = () => {
      const bounds = readBounds(containerRef?.current);
      setPos((prev) => {
        const targetX = prev.side === 'left' ? bounds.left + FAB_EDGE : bounds.left + bounds.width - FAB_SIZE - FAB_EDGE;
        return { side: prev.side, ...clampFab(targetX, prev.y, bounds, hasCart) };
      });
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [hasCart, containerRef]);

  useEffect(() => {
    if (hidden) {
      dragRef.current = null;
      setDragging(false);
    }
  }, [hidden]);

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      curX: pos.x,
      curY: pos.y,
      moved: false,
    };
  };

  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.hypot(dx, dy) <= FAB_DRAG_THRESHOLD) return;
      d.moved = true;
      setDragging(true);
    }
    const next = clampFab(d.originX + dx, d.originY + dy, readBounds(containerRef?.current), hasCart);
    d.curX = next.x;
    d.curY = next.y;
    setPos((prev) => ({ ...prev, x: next.x, y: next.y }));
  };

  const finishDrag = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
    if (d.moved) {
      suppressClickRef.current = true;
      setPos(snapFab(d.curX, d.curY, readBounds(containerRef?.current), hasCart));
    }
  };

  const onClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onOpen();
  };

  if (hidden) return null;

  return (
    <button
      type="button"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={onClick}
      style={{ left: pos.x, top: pos.y }}
      aria-label="Tanya Menu — Asisten rombongan (bisa digeser)"
      title="Tanya Menu (geser untuk pindah posisi)"
      className={cx(
        'fixed z-30 grid size-[52px] touch-none select-none place-items-center rounded-full bg-terakota-700 text-kertas shadow-lift ring-2 ring-kertas/90 hover:bg-terakota-800',
        dragging
          ? 'cursor-grabbing scale-105'
          : 'cursor-grab transition-[left,top,transform,background-color] duration-200 ease-out active:scale-95',
      )}
    >
      <MessageCircle strokeWidth={1.85} className="size-6" aria-hidden="true" />
    </button>
  );
}

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { table, cart, itemNotes, cartCount, myOrderIds } = useSession();
  const { data: menu, loading, error, reload } = useMenu();
  const { data: bestSellers } = useBestSellers();

  const [category, setCategory] = useState('semua');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedDish, setSelectedDish] = useState(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (searchParams.get('bantuan') === '1') {
      setAssistantOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const lines = useMemo(() => (menu ? cartLines(menu, cart, itemNotes) : []), [menu, cart, itemNotes]);
  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);

  const filtered = useMemo(() => {
    if (!menu) return [];
    const q = query.trim().toLowerCase();
    return menu.filter((m) => {
      if (category !== 'semua' && m.category !== category) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    });
  }, [menu, category, query]);

  const grouped = useMemo(() => {
    return categories
      .map((cat) => ({ ...cat, items: filtered.filter((m) => m.category === cat.id) }))
      .filter((g) => g.items.length > 0);
  }, [filtered]);

  const canOrder = Boolean(table);

  return (
    <div ref={containerRef} className="min-h-dvh pb-28">
      {/* Header halaman menu */}
      <header className="sticky top-0 z-20 border-b border-kopi-200 bg-kertas/95 px-4 py-3 md:px-8 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate font-display text-[28px] leading-none tracking-[-0.015em] text-kopi-950">Menu</h1>
            <p className="mt-1 text-xs font-medium text-kopi-600">
              {table ? `Pesanan untuk ${table.name}` : 'Wedang Uwuh Bu Ngadi, Patuk'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {myOrderIds.length > 0 && (
              <Link
                to="/pesanan"
                className="relative grid size-[44px] place-items-center rounded-[8px] border border-kopi-200 bg-kertas text-kopi-800 hover:bg-kopi-50"
                aria-label={`Lihat ${myOrderIds.length} pesanan saya`}
              >
                <ClipboardList strokeWidth={1.75} className="size-5" />
                <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-terakota-700 text-[11px] font-bold text-kertas">
                  {myOrderIds.length}
                </span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                if (searchOpen) setQuery('');
              }}
              className="grid size-[44px] place-items-center rounded-[8px] border border-kopi-200 bg-kertas text-kopi-800 hover:bg-kopi-50"
              aria-label={searchOpen ? 'Tutup pencarian' : 'Cari menu'}
            >
              {searchOpen ? <X strokeWidth={1.75} className="size-5" /> : <Search strokeWidth={1.75} className="size-5" />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="mt-3">
            <label htmlFor="menu-search" className="sr-only">
              Cari nama atau bahan menu
            </label>
            <input
              id="menu-search"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari wedang, kombucha, nasi pecel…"
              className={input}
            />
          </div>
        )}
      </header>

      {/* Pita mode lihat menu jika pengunjung datang dari landing/Google Maps tanpa scan QR */}
      {!canOrder && (
        <div className="mx-4 mt-4 flex items-center justify-between gap-3 border-l-2 border-terakota-700 py-1 pl-3">
          <p className="text-[13px] leading-snug text-kopi-700">Harga dan menu hari ini. Sudah duduk di kedai?</p>
          <Link
            to="/pesan"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[6px] border border-kopi-300 px-3 text-[13px] font-semibold text-kopi-950 hover:bg-kertas"
          >
            <QrCode strokeWidth={1.75} className="size-4" aria-hidden="true" />
            Pesan dari meja
          </Link>
        </div>
      )}

      {loading && <Loading text="Memuat daftar menu…" />}

      {error && (
        <div className="mx-4 mt-6 rounded-[6px] border border-[#f5c7c2] bg-[#fdf1f0] p-4 text-center">
          <p className="text-sm font-semibold text-[#b42318]">Menu belum berhasil dimuat</p>
          <p className="mt-1 text-xs text-kopi-700">{error}</p>
          <button type="button" onClick={reload} className={cx(btnSecondary, 'mt-3')}>
            Coba muat ulang
          </button>
        </div>
      )}

      {/* Paling laris minggu ini — paling atas agar langsung terlihat */}
      {!loading && !error && !query.trim() && bestSellers?.length > 0 && (
        <section className="mt-5">
          <h2 className="px-4 font-display text-[22px] md:px-8 leading-tight text-kopi-950">Paling sering dipesan</h2>
          <div className="mt-3 flex gap-3.5 overflow-x-auto px-4 pb-2 md:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {bestSellers.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedDish(item)}
                className="w-[144px] shrink-0 text-left"
              >
                <MenuThumb item={item} className="h-[176px] w-[144px]" width={144} height={176} eager />
                <p className="mt-2 line-clamp-2 text-[14px] font-semibold leading-snug text-kopi-900">
                  {item.name}
                </p>
                <p className="mt-0.5 text-xs font-semibold tabular-nums text-terakota-700">
                  {formatRupiah(item.price)}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Filter kategori tepat di bawah Paling laris agar tidak meloncat saat kategori diganti */}
      {!loading && !error && (
        <nav
          aria-label="Kategori menu"
          className="sticky top-[72px] z-10 mt-5 flex gap-5 overflow-x-auto border-b border-kopi-200 bg-kertas px-4 md:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {[{ id: 'semua', shortName: 'Semua' }, ...categories].map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                aria-pressed={active}
                className={cx(
                  '-mb-px min-h-[46px] shrink-0 border-b-2 text-[14px] font-semibold transition-colors',
                  active ? 'border-terakota-700 text-kopi-950' : 'border-transparent text-kopi-600 hover:text-kopi-950',
                )}
              >
                {cat.shortName}
              </button>
            );
          })}
        </nav>
      )}

      {/* Daftar menu per kategori */}
      {!loading && !error && grouped.length === 0 && (
        <EmptyState icon={Search} title="Menu tidak ditemukan">
          <p>Tidak ada hidangan yang cocok dengan “{query}”.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('semua');
            }}
            className={cx(btnSecondary, 'mt-4')}
          >
            Tampilkan semua menu
          </button>
        </EmptyState>
      )}

      {!loading && !error && (
        <div className="mt-5 space-y-8 px-4 md:px-8">
          {grouped.map((group) => (
            <section key={group.id}>
              <h2 className="border-b border-kopi-200 pb-2 font-display text-[24px] leading-tight text-kopi-950">
                {group.name}
              </h2>

              <ul className="grid md:grid-cols-2 md:gap-x-8 xl:grid-cols-3">
                {group.items.map((item) => {
                  const [minP, maxP] = priceRange(item);
                  const isSignature = ['wedang-uwuh-bungadi', 'kombucha', 'madu-jeruk'].includes(item.id);
                  return (
                    <li
                      key={item.id}
                      className={cx(
                        'relative grid grid-cols-[92px_1fr] gap-x-3.5 border-b border-kopi-100 py-4',
                        !item.available && 'opacity-65',
                      )}
                    >
                      <MenuThumb item={item} className="row-span-2 size-[92px]" width={92} height={92} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* Satu tombol detail yang membentang ke seluruh baris; tombol jumlah di atasnya (z-10) */}
                          <button
                            type="button"
                            onClick={() => item.available && setSelectedDish(item)}
                            aria-label={`Lihat detail ${item.name}`}
                            className="text-left text-[15px] font-semibold leading-snug text-kopi-950 after:absolute after:inset-0 hover:text-terakota-700"
                          >
                            {item.name}
                          </button>
                          {isSignature && item.available && (
                            <span className="rounded-[4px] bg-terakota-50 px-1.5 py-0.5 text-[11px] font-semibold text-terakota-800">
                              Khas kedai
                            </span>
                          )}
                          {!item.available && (
                            <span className="rounded-[4px] bg-kopi-100 px-1.5 py-0.5 text-[11px] font-semibold text-kopi-600">
                              Habis
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-kopi-600">{item.description}</p>
                      </div>
                      <div className="relative z-10 mt-2 flex items-center justify-between gap-2 self-end">
                        <span className="text-[14px] font-semibold tabular-nums text-terakota-700">
                          {minP === maxP ? formatRupiah(minP) : `${formatRupiah(minP)}–${formatRupiah(maxP)}`}
                        </span>
                        <MenuRowAction item={item} cart={cart} onOpenDetail={setSelectedDish} canOrder={canOrder} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Bilah keranjang mengambang; di layar lebar tetap selebar HP di tengah */}
      {canOrder && cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] p-4">
          <Link
            to="/keranjang"
            className="flex min-h-[58px] items-center justify-between rounded-[8px] bg-kopi-950 px-4 py-3 text-white shadow-lift transition-colors hover:bg-kopi-900"
          >
            <div>
              <p className="text-xs font-medium text-kopi-300">{cartCount} item dipilih</p>
              <p className="text-[16px] font-bold tabular-nums">{formatRupiah(total)}</p>
            </div>
            <span className="inline-flex items-center gap-2 text-[14px] font-semibold">
              Lihat pesanan
              <ShoppingBag strokeWidth={1.75} className="size-4 text-emas" aria-hidden="true" />
            </span>
          </Link>
        </div>
      )}

      <FloatingAssistantButton
        onOpen={() => setAssistantOpen(true)}
        hasCart={canOrder && cartCount > 0}
        hidden={assistantOpen || Boolean(selectedDish)}
        containerRef={containerRef}
      />
      <DishDetailSheet item={selectedDish} onClose={() => setSelectedDish(null)} canOrder={canOrder} />
      <AssistantSheet open={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </div>
  );
}
