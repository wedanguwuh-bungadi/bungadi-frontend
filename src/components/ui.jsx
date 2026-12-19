import { useEffect, useState } from 'react';
import { Bean, Coffee, Cookie, CookingPot, CupSoda, Leaf, LoaderCircle, Minus, Plus, Soup, WifiOff, X } from 'lucide-react';
import { ORDER_STATUS, PAYMENT_STATUS, elapsedLabel, isPaid, lineName } from '../utils/order';
import { categoryDefaultImage } from '../data/menu';

export const cx = (...classes) => classes.filter(Boolean).join(' ');

export const card = 'rounded-[8px] border border-kopi-200 bg-kertas shadow-soft';
export const btn =
  'inline-flex items-center justify-center gap-2 rounded-[8px] px-5 min-h-[48px] py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
export const btnPrimary = cx(btn, 'bg-terakota-700 text-kertas hover:bg-terakota-800');
export const btnSecondary = cx(btn, 'border border-kopi-200 bg-kertas text-kopi-900 hover:bg-kopi-100');
export const btnGhost = cx(btn, 'text-kopi-600 hover:bg-kopi-100 hover:text-kopi-900');
export const btnLight = cx(btn, 'bg-kertas text-kopi-900 hover:bg-kertas-tua');
export const btnOutlineLight = cx(btn, 'border border-emas/40 text-kertas hover:bg-white/10');
export const input =
  'w-full rounded-[8px] border border-kopi-200 bg-kertas px-[14px] min-h-[48px] text-[14px] text-kopi-900 placeholder:text-kopi-500 transition focus:border-terakota-700';

export function CupMark({ className = 'size-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 2v2" />
      <path d="M14 2v2" />
      <path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" />
      <path d="M6 2v2" />
    </svg>
  );
}

export function Logo({ light = false, subtitle = null }) {
  return (
    <span className={cx('inline-flex max-w-full items-center gap-2.5', light ? 'text-kertas' : 'text-kopi-900')}>
      <img
        src="/images/logo-bungadi.webp"
        alt=""
        width={40}
        height={40}
        className={cx(
          'size-[36px] shrink-0 rounded-[10px] bg-black object-cover sm:size-[40px]',
          light ? 'ring-1 ring-emas/40' : 'ring-1 ring-black/10',
        )}
      />
      <span className="min-w-0 leading-tight">
        <span className="block font-display text-[17px] font-bold tracking-[-0.015em] leading-[1.15] sm:text-[20px]">
          Wedang Uwuh Bu Ngadi
        </span>
        {subtitle && (
          <span className={cx('block text-[12px] font-medium leading-[16px]', light ? 'text-kopi-200' : 'text-kopi-600')}>
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}

const categoryIcon = {
  wedang: Coffee,
  kopi: Bean,
  jamu: Leaf,
  teh: CupSoda,
  makanan: CookingPot,
  snack: Cookie,
  tambahan: Soup,
};

export function MenuThumb({ item, className = 'size-[84px]', width = 84, height = 84, eager = false }) {
  const [broken, setBroken] = useState(false);
  const src = item?.image || categoryDefaultImage[item?.category];
  if (src && !broken) {
    return (
      <img
        src={src}
        alt={item?.name || 'Hidangan'}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setBroken(true)}
        className={cx(className, 'shrink-0 rounded-[4px] bg-kopi-100 object-cover')}
      />
    );
  }
  const Icon = categoryIcon[item?.category] ?? Coffee;
  return (
    <div className={cx(className, 'grid shrink-0 place-items-center rounded-[4px] bg-kopi-100 text-kopi-600')}>
      <Icon strokeWidth={1.5} className="size-1/3" aria-hidden="true" />
    </div>
  );
}

export function Photo({ src, alt, className, fallback, width, height, eager = false }) {
  const [broken, setBroken] = useState(!src);
  if (broken) return fallback ?? null;
  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setBroken(true)}
      className={className}
    />
  );
}

// Penghitung jumlah dengan target sentuh 44x44px ramah jari di HP
export function Stepper({ value, onChange, max = 99 }) {
  return (
    <div className="inline-flex items-center gap-[4px]">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className="grid size-[44px] place-items-center rounded-[6px] border border-kopi-200 bg-kertas text-kopi-900 transition-colors hover:bg-kopi-100"
        aria-label="Kurangi"
      >
        <Minus strokeWidth={1.75} className="size-[18px]" />
      </button>
      <span className="w-[28px] text-center text-[16px] font-semibold leading-[24px] tabular-nums text-kopi-900">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        className="grid size-[44px] place-items-center rounded-[6px] bg-terakota-700 text-kertas transition-colors hover:bg-terakota-800"
        aria-label="Tambah"
      >
        <Plus strokeWidth={1.75} className="size-[18px]" />
      </button>
    </div>
  );
}

const badgeBase =
  'inline-flex items-center gap-[6px] whitespace-nowrap rounded-full px-[10px] py-[4px] text-[12px] font-medium leading-[16px]';

export const StatusBadge = ({ status }) => {
  const s = ORDER_STATUS[status] ?? ORDER_STATUS.diterima;
  return (
    <span className={cx(badgeBase, s.badge)}>
      <span className={cx('size-[6px] rounded-full', s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  );
};

export const PaymentBadge = ({ status }) => {
  const s = PAYMENT_STATUS[status] ?? PAYMENT_STATUS.belum_bayar;
  return (
    <span className={cx(badgeBase, s.badge)}>
      <span className={cx('size-[6px] rounded-full', s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  );
};

export function OfflineBanner({ online }) {
  if (online) return null;
  return (
    <div className="flex items-center gap-2 bg-kopi-950 px-4 py-2.5 text-sm text-kertas" role="status" aria-live="polite">
      <WifiOff strokeWidth={1.5} className="size-4 shrink-0 text-emas" aria-hidden="true" />
      Sinyal terputus. Menu tetap bisa dilihat, namun pesanan baru terkirim setelah koneksi kembali.
    </div>
  );
}

// Panel bawah di HP, dialog terpusat di laptop — atau layar penuh (fullScreen) untuk chat HP
export function Sheet({ open, onClose, title, subtitle = null, fullScreen = false, children, footer = null }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className={cx(
        'fixed inset-0 z-50 flex justify-center sm:items-center sm:p-4',
        fullScreen ? 'items-stretch' : 'items-end',
      )}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0 animate-fade-in bg-kopi-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cx(
          'relative flex w-full animate-slide-up flex-col bg-kertas shadow-lift',
          fullScreen
            ? 'h-dvh rounded-none border-0 sm:h-[min(844px,calc(100dvh-2rem))] sm:max-w-[540px] sm:rounded-[12px] sm:border sm:border-kopi-200'
            : 'max-h-[92dvh] rounded-t-[14px] border border-kopi-200 sm:max-w-lg sm:rounded-[12px]',
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-kopi-200/80 px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-[22px] font-bold leading-tight text-kopi-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-kopi-600">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-[44px] shrink-0 place-items-center rounded-full text-kopi-700 hover:bg-kopi-100"
            aria-label="Tutup"
          >
            <X strokeWidth={1.75} className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div
            className={cx(
              'border-t border-kopi-200/80 bg-kertas px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]',
              fullScreen ? 'sm:rounded-b-[12px]' : 'rounded-b-[14px]',
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// Pengganti window.confirm() yang konsisten dengan tema kedai
export function ConfirmSheet({ open, onClose, onConfirm, title, description, confirmLabel = 'Ya, lanjutkan', danger = false }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-sm leading-relaxed text-kopi-700">{description}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={btnSecondary}>
          Batal
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={cx(
            btn,
            danger ? 'bg-[#b42318] text-white hover:bg-[#912018]' : 'bg-terakota-700 text-kertas hover:bg-terakota-800',
          )}
        >
          {confirmLabel}
        </button>
      </div>
    </Sheet>
  );
}

export const Spinner = ({ className = 'size-5' }) => (
  <LoaderCircle strokeWidth={1.5} className={cx(className, 'animate-spin')} aria-label="Memuat" />
);

export function Loading({ text = 'Memuat…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-kopi-600">
      <Spinner /> {text}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {Icon && <Icon strokeWidth={1.5} className="mb-3 size-8 text-kopi-400" aria-hidden="true" />}
      <p className="font-display text-[22px] font-bold text-kopi-900">{title}</p>
      {children && <div className="mt-1.5 max-w-xs text-sm text-kopi-600">{children}</div>}
    </div>
  );
}

export function InstagramIcon({ className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

/* ---------- Area staf (kasir & admin) ---------- */

export const panel = 'rounded-[12px] border border-(--staff-line) bg-white shadow-[0_1px_2px_rgb(21_17_13/0.04)]';
export const iconBtn =
  'grid size-[44px] shrink-0 place-items-center rounded-[8px] text-kopi-600 transition-colors hover:bg-kopi-50 hover:text-kopi-950 disabled:opacity-40';

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-kopi-950">{title}</h1>
        {subtitle && <p className="mt-1 text-[13px] text-kopi-600">{subtitle}</p>}
      </div>
      {children && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

// Tombol pilihan dalam satu lintasan cekung; item aktif terangkat putih. Ikon boleh komponen lucide atau gambar.
export function Segmented({ options, value, onChange, label, className }) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cx('inline-flex max-w-full gap-[2px] overflow-x-auto rounded-[10px] bg-(--staff-track) p-[3px]', className)}
    >
      {options.map((o) => {
        const active = o.id === value;
        const Icon = o.icon;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.id)}
            className={cx(
              'inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-3 text-[13px] font-semibold transition-[background-color,color,box-shadow]',
              active
                ? 'bg-white text-kopi-950 shadow-[0_1px_2px_rgb(21_17_13/0.1),0_0_0_1px_rgb(21_17_13/0.04)]'
                : 'text-kopi-600 hover:text-kopi-950',
            )}
          >
            {o.img ? (
              <img src={o.img} alt="" width={18} height={18} className={cx('size-[18px]', !active && 'opacity-55')} />
            ) : (
              Icon && <Icon strokeWidth={1.75} className={cx('size-4', !active && 'opacity-70')} aria-hidden="true" />
            )}
            {o.label}
            {o.count != null && (
              <span
                className={cx(
                  'min-w-5 rounded-[5px] px-1 text-center text-[11px] tabular-nums',
                  active ? 'bg-kopi-950 text-white' : 'bg-black/[0.06] text-kopi-700',
                )}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="grid min-h-[44px] min-w-[44px] shrink-0 place-items-center rounded-[8px] disabled:opacity-50"
    >
      <span className={cx('relative h-6 w-[42px] rounded-full transition-colors', checked ? 'bg-daun' : 'bg-kopi-300')}>
        <span
          className={cx(
            'absolute top-[3px] left-[3px] size-[18px] rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform motion-reduce:transition-none',
            checked && 'translate-x-[18px]',
          )}
        />
      </span>
    </button>
  );
}

export const categoryOptions = (categories, withAll = true) => [
  ...(withAll ? [{ id: 'semua', label: 'Semua' }] : []),
  ...categories.map((c) => ({ id: c.id, label: c.shortName, img: c.icon })),
];


// Lama pesanan sejak masuk: hijau → oranye (≥30 menit) → merah berdenyut (≥45 menit).
// Warna pakai hex supaya tidak ikut terbalik di kartu gelap (.ticket-dark).
const TIMER_TONE = {
  ok: { box: 'bg-[#e8f5ec] text-[#166534] ring-[#b9e0c4]', dot: 'bg-[#22c55e]' },
  warn: { box: 'bg-[#ffedd5] text-[#9a3412] ring-[#fdba74]', dot: 'bg-[#f97316]' },
  late: { box: 'bg-[#c81e1e] text-[#fff] ring-[#ef4444]/50', dot: 'bg-[#fff]' },
};

export function OrderTimer({ createdAt, now, className }) {
  const { text, late, warn } = elapsedLabel(createdAt, now);
  const tone = TIMER_TONE[late ? 'late' : warn ? 'warn' : 'ok'];
  return (
    <span
      className={cx(
        'inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold tabular-nums ring-1',
        tone.box,
        late && 'shadow-[0_0_0_3px_rgb(200_30_30/0.18)]',
        className,
      )}
      title={late ? 'Pesanan sudah menunggu terlalu lama' : 'Lama menunggu'}
    >
      <span className="relative flex size-2" aria-hidden="true">
        {late && <span className={cx('absolute inset-0 animate-ping rounded-full opacity-75 motion-reduce:hidden', tone.dot)} />}
        <span className={cx('relative size-2 rounded-full', tone.dot)} />
      </span>
      {text}
      {late && <span className="sr-only"> (terlambat)</span>}
    </span>
  );
}

// Warna kartu: bungkus (take away) = versi gelap kartu meja (lihat .ticket-dark di index.css)
export const isTakeaway = (order) => order.orderType === 'bungkus';
export const orderTone = (order) =>
  isTakeaway(order) ? 'ticket-dark' : 'border-(--staff-line) bg-white';

export function OrderTypeTag({ order, large = false }) {
  const size = large ? 'text-[14px]' : 'text-[11px]';
  return isTakeaway(order) ? (
    <span className={cx('rounded-[5px] bg-emas px-1.5 py-px font-semibold text-[#1c1611]', size)}>Bungkus</span>
  ) : (
    <span className={cx('rounded-[5px] bg-kopi-100 px-1.5 py-px font-semibold text-kopi-800', size)}>Makan di tempat</span>
  );
}

// Geser kartu antar kolom status (HTML5 drag & drop; tombol tetap ada untuk layar sentuh)
export const dragCard = (order) => ({
  draggable: isPaid(order),
  onDragStart: (e) => {
    e.dataTransfer.setData('text/order-id', order.id);
    e.dataTransfer.effectAllowed = 'move';
  },
});

export function useDropColumn(onDrop) {
  const [over, setOver] = useState(null);
  const props = (status) => ({
    onDragOver: (e) => {
      if (!e.dataTransfer.types.includes('text/order-id')) return;
      e.preventDefault();
      setOver(status);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOver(null);
    },
    onDrop: (e) => {
      e.preventDefault();
      setOver(null);
      const id = e.dataTransfer.getData('text/order-id');
      if (id) onDrop(id, status);
    },
  });
  return [over, props];
}

// Isi kartu pesanan yang sama untuk kasir & dapur: kode + timer, meja, jenis + nama.
// `large` untuk dapur: dibaca sambil berdiri, bukan dari dekat.
export function OrderHead({ order, now, since, hoverTitle = false, large = false }) {
  return (
    <>
      <span className={cx('flex items-center justify-between gap-2 tabular-nums text-kopi-500', large ? 'text-[15px]' : 'text-[12px]')}>
        <span className="font-semibold text-kopi-600">#{order.code}</span>
        <OrderTimer createdAt={since ?? order.createdAt} now={now} className={large && 'h-9! px-3! text-[17px]!'} />
      </span>
      <span
        className={cx(
          'mt-1 block font-semibold leading-snug text-kopi-950',
          large ? 'text-[24px]' : 'text-[17px]',
          hoverTitle && 'group-hover:underline group-hover:underline-offset-4',
        )}
      >
        {order.tableName}
      </span>
      <span className={cx('mt-0.5 flex flex-wrap items-center gap-1.5 text-kopi-600', large ? 'text-[16px]' : 'text-[13px]')}>
        <OrderTypeTag order={order} large={large} />
        {order.customerName}
      </span>
    </>
  );
}

// Daftar item; catatan diawali "+" supaya terbaca sebagai permintaan tambahan untuk porsi itu
export function OrderItemList({ items, className, large = false }) {
  return (
    <ul className={cx(large ? 'space-y-2.5 text-[20px] font-medium text-kopi-950' : 'space-y-1.5 text-[14px] text-kopi-800', className)}>
      {items.map((it, idx) => (
        <li key={`${it.menuId}-${it.choiceId}-${idx}`} className="flex gap-2.5">
          <span
            className={cx(
              'grid shrink-0 place-items-center rounded-[6px] bg-kopi-50 px-1 font-semibold tabular-nums text-kopi-950',
              large ? 'h-9 min-w-9 text-[20px]' : 'h-6 min-w-6 text-[12px]',
            )}
          >
            {it.qty}
          </span>
          <span className="pt-0.5 leading-snug">
            {lineName(it)}
            {it.note && <span className={cx('block font-medium text-terakota-700', large ? 'text-[17px]' : 'text-[12px]')}>+ {it.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Pilihan rentang waktu bersama untuk halaman Ringkasan & Transaksi
export const PERIOD_OPTIONS = [
  { id: 1, label: 'Hari ini' },
  { id: 7, label: '7 hari' },
  { id: 30, label: '30 hari' },
  { id: 'custom', label: 'Custom' },
];

// Rentang tanggal "dari – sampai" (tanggal WIB 'YYYY-MM-DD'); urutan dibalik otomatis bila terbalik
export function DateRange({ from, to, min, max, onChange, className }) {
  const set = (a, b) => (a && b ? onChange(a <= b ? [a, b] : [b, a]) : undefined);
  const inputCls =
    'min-h-[40px] w-0 min-w-0 flex-1 rounded-[8px] bg-white px-2.5 text-[13px] font-medium tabular-nums text-kopi-950 shadow-[0_1px_2px_rgb(21_17_13/0.06)] sm:w-auto sm:flex-none';
  return (
    <div
      role="group"
      aria-label="Rentang tanggal"
      className={cx('inline-flex w-full min-w-0 items-center gap-1.5 rounded-[10px] bg-(--staff-track) p-[3px] sm:w-auto', className)}
    >
      <input type="date" value={from} min={min} max={max} onChange={(e) => set(e.target.value, to)} aria-label="Dari tanggal" className={inputCls} />
      <span className="px-0.5 text-[12px] font-medium text-kopi-500" aria-hidden="true">s/d</span>
      <input type="date" value={to} min={min} max={max} onChange={(e) => set(from, e.target.value)} aria-label="Sampai tanggal" className={inputCls} />
    </div>
  );
}
