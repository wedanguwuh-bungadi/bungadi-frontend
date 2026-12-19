import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  LayoutGrid,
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
  MenuSkeleton,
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
  const [portionNotes, setPortionNotes] = useState(['']);

  useEffect(() => {
    if (item) {
      setChoiceId(item.option?.choices[0]?.id ?? null);
      setQty(1);
      setPortionNotes(['']);
    }
  }, [item]);

  if (!item) return null;

  const activeChoice = item.option?.choices.find((c) => c.id === choiceId);
  const unitPrice = activeChoice?.price ?? item.price;

  const updateQty = (next) => {
    const safe = Math.max(1, next);
    setQty(safe);
    setPortionNotes((prev) => Array.from({ length: safe }, (_, i) => prev[i] ?? ''));
  };

  const updateNote = (index, val) => {
    setPortionNotes((prev) => {
      const next = Array.from({ length: qty }, (_, i) => prev[i] ?? '');
      next[index] = val;
      return next;
    });
  };

  const handleAdd = () => {
    addItems([
      {
        key: cartKey(item.id, choiceId),
        qty,
        notes: portionNotes.slice(0, qty).map((n) => n.trim()),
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
            <Stepper value={qty} onChange={updateQty} />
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
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="dish-note-0" className="block text-[14px] font-semibold text-kopi-900">
              {qty > 1 ? `Catatan per porsi (${qty} porsi, opsional)` : 'Catatan dapur (opsional)'}
            </label>
          </div>
          <div className="mt-2 space-y-2">
            {Array.from({ length: qty }).map((_, idx) => (
              <div key={idx} className={qty > 1 ? 'flex items-center gap-2' : undefined}>
                {qty > 1 && (
                  <label htmlFor={`dish-note-${idx}`} className="w-[54px] shrink-0 text-xs font-semibold text-kopi-600">
                    Porsi {idx + 1}
                  </label>
                )}
                <input
                  id={`dish-note-${idx}`}
                  type="text"
                  value={portionNotes[idx] ?? ''}
                  onChange={(e) => updateNote(idx, e.target.value)}
                  placeholder={idx === 0 ? 'Contoh: gula dipisah, tidak terlalu manis, tanpa es' : `Catatan porsi ${idx + 1} (opsional)`}
                  className={cx(input, qty > 1 && 'min-h-[42px] text-[13px]')}
                />
              </div>
            ))}
          </div>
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
        className="inline-flex h-[36px] items-center rounded-[8px] border border-kopi-200 bg-kertas px-3 text-xs font-semibold text-kopi-800 transition-colors hover:border-kopi-300 hover:bg-kopi-50"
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
        className="inline-flex h-[36px] items-center gap-1 rounded-[8px] border border-kopi-200 bg-kertas px-3 text-xs font-semibold text-kopi-900 transition-colors hover:border-terakota-600 hover:bg-terakota-50 hover:text-terakota-800"
      >
        <Plus strokeWidth={2} className="size-3.5 text-terakota-700" aria-hidden="true" />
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
        className="inline-flex h-[36px] items-center gap-1 rounded-[8px] bg-terakota-700 px-3 text-xs font-semibold text-kertas hover:bg-terakota-800"
      >
        {totalQty} dipilih · +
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

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.id !== 'tambahan'),
    [],
  );

  const visibleMenu = useMemo(
    () => (menu ? menu.filter((m) => m.category !== 'tambahan') : []),
    [menu],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleMenu.filter((m) => {
      if (category !== 'semua' && m.category !== category) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    });
  }, [visibleMenu, category, query]);

  const grouped = useMemo(() => {
    return visibleCategories
      .map((cat) => ({ ...cat, items: filtered.filter((m) => m.category === cat.id) }))
      .filter((g) => g.items.length > 0);
  }, [visibleCategories, filtered]);

  const canOrder = Boolean(table);

  // Link undangan dari backend: /menu?table=M01&group=GRP-XXXXXX
  const linkTable = searchParams.get('table');
  const linkGroup = searchParams.get('group');
  if (linkGroup) return <Navigate to={`/grup/${linkGroup}${linkTable ? `?table=${linkTable}` : ''}`} replace />;
  if (linkTable) return <Navigate to={`/meja/${linkTable}`} replace />;

  return (
    <div ref={containerRef} className="min-h-dvh pb-28 lg:pb-12">
      {/* Header halaman menu — penuh edge-to-edge */}
      <header className="sticky top-0 z-30 border-b border-kopi-200 bg-kertas/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1800px] px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link to="/" aria-label="Ke beranda kedai" className="hidden shrink-0 sm:block">
                <img
                  src="/images/logo-bungadi.webp"
                  alt=""
                  width={36}
                  height={36}
                  className="size-9 rounded-[8px] ring-1 ring-kopi-200"
                />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate font-display text-[26px] leading-none tracking-[-0.015em] text-kopi-950 sm:text-[28px]">
                  Menu
                </h1>
                <p className="mt-1 truncate text-xs font-medium text-kopi-600">
                  {table ? `Pesanan untuk ${table.name}` : 'Wedang Uwuh Bu Ngadi, Patuk'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Pencarian langsung tampil di tablet/laptop */}
              <div className="relative hidden md:block md:w-[280px] lg:w-[380px]">
                <Search strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-kopi-500" aria-hidden="true" />
                <label htmlFor="menu-search-desktop" className="sr-only">
                  Cari nama atau bahan menu
                </label>
                <input
                  id="menu-search-desktop"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari wedang, kombucha, nasi pecel…"
                  className={cx(input, 'h-[42px] pl-9 text-sm')}
                />
              </div>

              {/* Tombol Tanya Menu langsung di header untuk tablet/laptop */}
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className="hidden min-h-[42px] items-center gap-2 rounded-[8px] border border-terakota-200 bg-terakota-50 px-3.5 text-xs font-semibold text-terakota-800 transition-colors hover:border-terakota-400 hover:bg-terakota-100 md:inline-flex"
              >
                <MessageCircle strokeWidth={1.75} className="size-4 text-terakota-700" aria-hidden="true" />
                Tanya Menu
              </button>

              {myOrderIds.length > 0 && (
                <Link
                  to="/pesanan"
                  className="relative inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[8px] border border-kopi-200 bg-kertas px-3 text-kopi-800 hover:bg-kopi-50"
                  aria-label={`Lihat ${myOrderIds.length} pesanan saya`}
                >
                  <ClipboardList strokeWidth={1.75} className="size-5" />
                  <span className="hidden text-xs font-semibold sm:inline">Pesanan</span>
                  <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-terakota-700 text-[11px] font-bold text-kertas">
                    {myOrderIds.length}
                  </span>
                </Link>
              )}

              {canOrder && cartCount > 0 && (
                <Link
                  to="/keranjang"
                  className="hidden min-h-[42px] items-center gap-2 rounded-[8px] bg-kopi-950 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-kopi-900 md:inline-flex xl:hidden"
                >
                  <ShoppingBag strokeWidth={1.75} className="size-4 text-emas" aria-hidden="true" />
                  <span>{cartCount} item · {formatRupiah(total)}</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  if (searchOpen) setQuery('');
                }}
                className="grid size-[44px] place-items-center rounded-[8px] border border-kopi-200 bg-kertas text-kopi-800 hover:bg-kopi-50 md:hidden"
                aria-label={searchOpen ? 'Tutup pencarian' : 'Cari menu'}
              >
                {searchOpen ? <X strokeWidth={1.75} className="size-5" /> : <Search strokeWidth={1.75} className="size-5" />}
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="mt-3 md:hidden">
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
        </div>
      </header>

      {loading && <MenuSkeleton />}

      {error && (
        <div className="mx-auto mt-6 max-w-[1800px] px-4 sm:px-6 lg:px-8">
          <div className="rounded-[8px] border border-[#f5c7c2] bg-[#fdf1f0] p-4 text-center">
            <p className="text-sm font-semibold text-[#b42318]">Menu belum berhasil dimuat</p>
            <p className="mt-1 text-xs text-kopi-700">{error}</p>
            <button type="button" onClick={reload} className={cx(btnSecondary, 'mt-3')}>
              Coba muat ulang
            </button>
          </div>
        </div>
      )}

      {/* Layout utama penuh layar: 1 kolom HP, 2 kolom (kategori + menu) di lg, 3 kolom (kategori + menu + panel kanan) di xl */}
      {!loading && !error && (
        <div className="mx-auto max-w-[1800px] px-4 pt-5 sm:px-6 lg:grid lg:grid-cols-[224px_1fr] lg:items-start lg:gap-7 lg:px-8 lg:pt-6 xl:grid-cols-[224px_1fr_320px]">
          {/* SIDEBAR KIRI (Laptop lg+): Kategori dengan ikon + pintasan asisten */}
          <aside className="hidden lg:sticky lg:top-[84px] lg:block">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-kopi-500">Kategori</p>
            <nav aria-label="Kategori menu desktop" className="mt-2 space-y-1">
              {[{ id: 'semua', shortName: 'Semua menu', icon: null }, ...visibleCategories].map((cat) => {
                const active = category === cat.id;
                const count = cat.id === 'semua' ? visibleMenu.length : visibleMenu.filter((m) => m.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    aria-pressed={active}
                    className={cx(
                      'flex w-full items-center justify-between gap-2 rounded-[8px] px-3 py-2.5 text-left text-[13.5px] font-semibold transition-colors',
                      active
                        ? 'bg-terakota-700 text-kertas'
                        : 'text-kopi-800 hover:bg-kopi-50 hover:text-kopi-950',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {cat.icon ? (
                        <img
                          src={cat.icon}
                          alt=""
                          width={16}
                          height={16}
                          className={cx('size-4 shrink-0', active ? 'brightness-0 invert' : 'opacity-80')}
                        />
                      ) : (
                        <LayoutGrid strokeWidth={1.75} className="size-4 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{cat.shortName}</span>
                    </span>
                    <span className={cx('text-xs tabular-nums', active ? 'text-kertas/80' : 'text-kopi-400')}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-5 rounded-[10px] border border-terakota-200/80 bg-terakota-50/60 p-3.5">
              <p className="text-xs font-semibold text-terakota-900">Datang rombongan?</p>
              <p className="mt-1 text-xs leading-relaxed text-kopi-700">
                Sebutkan jumlah orang dan anggaran, kami bantu pilihkan menunya.
              </p>
              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className={cx(btnPrimary, 'mt-3 min-h-[38px] w-full text-xs')}
              >
                <MessageCircle strokeWidth={1.75} className="size-3.5" aria-hidden="true" />
                Tanya Menu
              </button>
            </div>
          </aside>

          {/* KOLOM TENGAH: Paling sering dipesan + Daftar Menu */}
          <div className="min-w-0">
            {/* Pita mode lihat menu untuk HP/tablet (< xl); di xl pindah ke panel kanan */}
            {!canOrder && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-kopi-200 bg-kopi-50/70 px-4 py-3 xl:hidden">
                <p className="text-[13px] leading-snug text-kopi-700">
                  Harga dan menu hari ini. Sudah duduk di kedai?
                </p>
                <Link
                  to="/pesan"
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[6px] border border-kopi-300 bg-kertas px-3.5 text-[13px] font-semibold text-kopi-950 transition-colors hover:border-terakota-700 hover:text-terakota-700"
                >
                  <QrCode strokeWidth={1.75} className="size-4" aria-hidden="true" />
                  Pesan dari meja
                </Link>
              </div>
            )}

            {/* Paling sering dipesan */}
            {!query.trim() && bestSellers?.length > 0 && (
              <section className="mb-6 lg:mb-8">
                <h2 className="font-display text-[22px] leading-tight text-kopi-950">Paling sering dipesan</h2>
                <div className="-mx-4 mt-3 flex gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3.5 sm:overflow-visible sm:px-0 lg:grid-cols-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {bestSellers.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedDish(item)}
                      className="group w-[144px] shrink-0 text-left sm:w-auto"
                    >
                      <MenuThumb
                        item={item}
                        className="h-[170px] w-[144px] transition-transform duration-200 group-hover:scale-[1.02] sm:aspect-[4/4.2] sm:h-auto sm:w-full"
                        width={144}
                        height={170}
                        eager
                      />
                      <p className="mt-2 line-clamp-2 text-[13.5px] font-semibold leading-snug text-kopi-900 group-hover:text-terakota-700">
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

            {/* Filter kategori horizontal khusus HP & tablet (< lg), tepat di bawah Paling sering dipesan */}
            <nav
              aria-label="Kategori menu"
              className="sticky top-[68px] z-20 -mx-4 mb-5 border-y border-kopi-200 bg-kertas py-2.5 sm:-mx-6 lg:hidden"
            >
              <div className="flex gap-2 overflow-x-auto px-4 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {[{ id: 'semua', shortName: 'Semua', icon: null }, ...visibleCategories].map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      aria-pressed={active}
                      className={cx(
                        'inline-flex h-[38px] shrink-0 items-center gap-2 rounded-[8px] border px-3 text-[13px] font-semibold transition-colors',
                        active
                          ? 'border-terakota-700 bg-terakota-700 text-kertas'
                          : 'border-kopi-200 bg-kopi-50/70 text-kopi-800 hover:border-kopi-300 hover:bg-kopi-100/70',
                      )}
                    >
                      {cat.icon ? (
                        <img
                          src={cat.icon}
                          alt=""
                          width={16}
                          height={16}
                          className={cx('size-4 shrink-0', active ? 'brightness-0 invert' : 'opacity-80')}
                        />
                      ) : (
                        <LayoutGrid strokeWidth={1.75} className="size-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{cat.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </nav>

            {grouped.length === 0 ? (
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
            ) : (
              <div className="space-y-9">
                {grouped.map((group) => (
                  <section key={group.id}>
                    <div className="flex items-baseline justify-between border-b border-kopi-200 pb-2">
                      <h2 className="font-display text-[23px] leading-tight text-kopi-950">{group.name}</h2>
                      <span className="text-xs font-medium text-kopi-500">{group.items.length} menu</span>
                    </div>

                    <ul className="mt-2 grid sm:mt-4 sm:grid-cols-2 sm:gap-3.5 2xl:grid-cols-3">
                      {group.items.map((item) => {
                        const [minP, maxP] = priceRange(item);
                        const isSignature = ['wedang-uwuh-bungadi', 'kombucha', 'madu-jeruk'].includes(item.id);
                        return (
                          <li
                            key={item.id}
                            className={cx(
                              'relative isolate flex items-center gap-3.5 border-b border-kopi-100 py-3.5 transition-colors sm:items-stretch sm:rounded-[10px] sm:border sm:border-kopi-200/80 sm:bg-kertas sm:p-3 sm:hover:border-kopi-300',
                              !item.available && 'opacity-65',
                            )}
                          >
                            <MenuThumb item={item} className="size-[84px] shrink-0 rounded-[8px]" width={84} height={84} />
                            <div className="flex min-w-0 flex-1 flex-col justify-between">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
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
                                {item.description && (
                                  <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-kopi-600">{item.description}</p>
                                )}
                              </div>

                              <div className="relative z-10 mt-2 flex items-center justify-between gap-2">
                                <span className="text-[14px] font-semibold tabular-nums text-terakota-700">
                                  {minP === maxP ? formatRupiah(minP) : `${formatRupiah(minP)}–${formatRupiah(maxP)}`}
                                </span>
                                <MenuRowAction item={item} cart={cart} onOpenDetail={setSelectedDish} canOrder={canOrder} />
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </div>

          {/* PANEL KANAN (Desktop xl+): Keranjang langsung atau Info Pesan dari Meja */}
          <aside className="hidden xl:sticky xl:top-[84px] xl:block">
            {canOrder ? (
              <div className="rounded-[12px] border border-kopi-200 bg-kopi-50/50 p-4">
                <div className="flex items-center justify-between border-b border-kopi-200 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-kopi-950">Pesananmu</h2>
                    <p className="text-xs text-kopi-600">{table.name}</p>
                  </div>
                  {cartCount > 0 && (
                    <span className="rounded-full bg-terakota-50 px-2.5 py-0.5 text-xs font-semibold text-terakota-800">
                      {cartCount} item
                    </span>
                  )}
                </div>

                {lines.length === 0 ? (
                  <div className="py-8 text-center">
                    <ShoppingBag strokeWidth={1.5} className="mx-auto size-8 text-kopi-300" aria-hidden="true" />
                    <p className="mt-2.5 text-xs leading-relaxed text-kopi-600">
                      Keranjang masih kosong. Pilih menu di sebelah kiri untuk mulai memesan.
                    </p>
                  </div>
                ) : (
                  <>
                    <ul className="mt-2 max-h-[340px] divide-y divide-kopi-200/70 overflow-y-auto">
                      {lines.map((l) => (
                        <li key={l.key} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-kopi-950">
                              {l.qty}× {l.name}
                            </p>
                            {l.choice && <p className="text-[11px] text-kopi-600">{l.choice}</p>}
                          </div>
                          <span className="shrink-0 font-semibold tabular-nums text-kopi-900">
                            {formatRupiah(l.price * l.qty)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex items-baseline justify-between border-t border-kopi-200 pt-3">
                      <span className="text-xs font-medium text-kopi-600">Total</span>
                      <span className="text-[18px] font-bold tabular-nums text-kopi-950">{formatRupiah(total)}</span>
                    </div>
                    <Link to="/keranjang" className={cx(btnPrimary, 'mt-3.5 min-h-[46px] w-full text-sm')}>
                      Lihat pesanan
                    </Link>
                  </>
                )}
              </div>
            ) : (
              <div className="rounded-[12px] border border-kopi-200 bg-kopi-50/50 p-5">
                <div className="grid size-10 place-items-center rounded-[8px] bg-terakota-50 text-terakota-700">
                  <QrCode strokeWidth={1.75} className="size-5" aria-hidden="true" />
                </div>
                <h2 className="mt-3 font-display text-[20px] leading-tight text-kopi-950">Pesan langsung dari meja</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-kopi-600">
                  Sudah duduk di kedai? Scan QR di mejamu atau pilih nomor meja supaya bisa langsung memesan tanpa antre di kasir.
                </p>
                <Link to="/pesan" className={cx(btnPrimary, 'mt-4 min-h-[44px] w-full text-sm')}>
                  <QrCode strokeWidth={1.75} className="size-4" aria-hidden="true" />
                  Pilih meja / Scan QR
                </Link>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Bilah keranjang mengambang khusus HP (< md); di tablet/laptop sudah ada tombol di header */}
      {canOrder && cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[480px] p-4 md:hidden">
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

      {/* Tombol melayang Tanya Menu khusus HP (< md); di tablet/laptop cukup satu tombol di header */}
      <div className="md:hidden">
        <FloatingAssistantButton
          onOpen={() => setAssistantOpen(true)}
          hasCart={canOrder && cartCount > 0}
          hidden={assistantOpen || Boolean(selectedDish)}
          containerRef={containerRef}
        />
      </div>
      <DishDetailSheet item={selectedDish} onClose={() => setSelectedDish(null)} canOrder={canOrder} />
      <AssistantSheet open={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </div>
  );
}
