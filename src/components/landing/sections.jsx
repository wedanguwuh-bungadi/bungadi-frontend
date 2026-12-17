import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { site } from '../../data/site';
import { initialMenu } from '../../data/menu';
import { formatRupiah } from '../../utils/format';
import { cx } from '../ui';
import { frame, h2, wrap } from './Hero';

const spices = ['Secang', 'Jahe bakar', 'Cengkeh', 'Kayu manis', 'Gula batu'];

export function Story() {
  return (
    <section id="cerita" className={cx(frame, 'bg-kertas')}>
      <div className={cx(wrap, 'grid items-center gap-10 md:grid-cols-[1.15fr_0.85fr] lg:gap-20 2xl:gap-28')}>
        <div>
          <h2 data-reveal className={cx(h2, 'max-w-[17ch] text-kopi-950')}>
            Rempahnya diracik sendiri, diminum sambil memandang lembah
          </h2>
          <p data-anim="up" className="mt-6 max-w-[56ch] text-[16px] leading-[1.7] text-kopi-600 2xl:text-[19px]">
            Wedang Uwuh Bu Ngadi ada di tepi jalan Patuk–Tawang, Gunungkidul. Wedangnya diracik dari rempah pilihan, lalu
            disajikan di balkon kayu lantai dua. Selain wedang ada jamu, kopi, teh, dan masakan rumahan seperti nasi pecel,
            soto ayam, dan mendoan.
          </p>
          <ul data-anim="up" aria-label="Isi wedang uwuh" className="mt-7 flex flex-wrap gap-2">
            {spices.map((s) => (
              <li key={s} className="rounded-full bg-kopi-50 px-3.5 py-2 text-[13px] font-semibold text-kopi-800">
                {s}
              </li>
            ))}
          </ul>
        </div>

        <figure data-anim="clip" className="relative">
          <img
            src={site.photos.wedangAsli}
            alt="Wedang uwuh merah dalam karaf kaca dan gelas kecil di meja kayu, dengan pagar balkon di belakangnya"
            width={864}
            height={1024}
            loading="lazy"
            className="h-[420px] w-full rounded-[8px] object-cover object-[50%_65%] sm:h-[520px] md:h-[480px] lg:h-[min(820px,calc(100svh-200px))]"
          />
          <figcaption className="mt-3 text-[13px] text-kopi-500">Wedang Uwuh Bu Ngadi, disajikan dalam karaf kecil.</figcaption>
        </figure>
      </div>
    </section>
  );
}

const menuTabs = [
  { id: 'wedang', label: 'Wedang & jamu', cats: ['wedang', 'jamu'] },
  { id: 'kopi', label: 'Kopi & teh', cats: ['kopi', 'teh'] },
  { id: 'makan', label: 'Makanan', cats: ['makanan', 'snack'] },
];

export function MenuBoard() {
  const [tab, setTab] = useState(menuTabs[0].id);
  const items = initialMenu.filter((m) => menuTabs.find((t) => t.id === tab).cats.includes(m.category)).slice(0, 5);
  const [activeId, setActiveId] = useState(null);
  const active = items.find((m) => m.id === activeId) ?? items[0];

  return (
    <section id="menu" className={cx(frame, 'bg-kopi-950 text-white')}>
      <div className={cx(wrap, 'grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16')}>
        <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 data-reveal className={h2}>
              Menu kedai
            </h2>
            <Link
              to="/menu"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-emas underline-offset-4 hover:underline"
            >
              Semua {initialMenu.length} menu
              <ArrowUpRight strokeWidth={1.75} className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div data-anim="up" role="tablist" aria-label="Kategori menu" className="mt-6 flex gap-2 overflow-x-auto">
            {menuTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  setActiveId(null);
                }}
                className={cx(
                  'min-h-[44px] shrink-0 rounded-full px-4 text-[14px] font-semibold transition-colors',
                  tab === t.id ? 'bg-white text-kopi-950' : 'text-white/70 hover:bg-white/10 hover:text-white',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <ul role="tabpanel" aria-label={menuTabs.find((t) => t.id === tab).label} className="mt-5">
            {items.map((m) => (
              <li key={m.id} data-anim="up">
                <Link
                  to="/menu"
                  onMouseEnter={() => setActiveId(m.id)}
                  onFocus={() => setActiveId(m.id)}
                  className={cx(
                    'grid grid-cols-[56px_1fr_auto] items-center gap-4 rounded-[8px] px-2 py-2.5 transition-colors lg:grid-cols-[1fr_auto] lg:px-3 lg:py-3 2xl:py-4',
                    active.id === m.id ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]',
                  )}
                >
                  <img
                    src={m.image}
                    alt=""
                    width={112}
                    height={112}
                    loading="lazy"
                    className="size-14 rounded-[6px] object-cover lg:hidden"
                  />
                  <span className="min-w-0">
                    <span className="block font-display text-[18px] font-bold leading-tight lg:text-[21px] 2xl:text-[26px]">{m.name}</span>
                    <span className="mt-0.5 block truncate text-[13px] text-white/60 2xl:text-[15px]">{m.description}</span>
                  </span>
                  <span className="text-[15px] font-semibold tabular-nums text-emas 2xl:text-[18px]">{formatRupiah(m.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Foto pratinjau mengikuti baris yang disorot (desktop) */}
        <figure data-anim="clip" className="relative hidden h-[min(820px,calc(100svh-210px))] overflow-hidden rounded-[8px] bg-white/5 lg:block">
          {items.map((m) => (
            <img
              key={m.id}
              src={m.image}
              alt={m.id === active.id ? m.name : ''}
              width={640}
              height={640}
              loading="lazy"
              className={cx(
                'absolute inset-0 size-full object-cover transition-opacity duration-500',
                m.id === active.id ? 'opacity-100' : 'opacity-0',
              )}
            />
          ))}
          <figcaption className="absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgb(22_18_15/0.85),rgb(22_18_15/0))] px-6 pt-16 pb-5">
            <span className="block font-display text-[24px] font-bold">{active.name}</span>
            <span className="mt-1 block max-w-[44ch] text-[13px] leading-relaxed text-white/75">
              {active.longDescription ?? active.description}
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

const gallery = [
  { src: '/images/menu/soto-ayam.webp', alt: 'Semangkuk soto ayam dengan telur dan sambal di meja kayu', caption: 'Soto ayam hangat', pos: '50% 50%' },
  { src: site.photos.jamuPatuk, alt: 'Tiga gelas jamu di pagar balkon menghadap lembah hijau', caption: 'Jamu di pagar balkon', pos: '50% 70%' },
  { src: site.photos.wedangAsli, alt: 'Karaf wedang uwuh di meja kayu', caption: 'Wedang uwuh dalam karaf', pos: '50% 60%' },
  { src: '/images/menu/kopi-tubruk.webp', alt: 'Kopi tubruk dalam cangkir enamel di meja kayu', caption: 'Kopi tubruk di meja kayu', pos: '50% 50%' },
  { src: '/images/menu/nasi-pecel.webp', alt: 'Nasi pecel dengan telur ceplok dan rempeyek di atas daun pisang', caption: 'Nasi pecel rumahan', pos: '50% 50%' },
];

export function Gallery() {
  const [open, setOpen] = useState(0);
  return (
    <section id="suasana" className={cx(frame, 'bg-kopi-50')}>
      <div className={wrap}>
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 data-reveal className={cx(h2, 'text-kopi-950')}>
            Suasana kedai
          </h2>
          <p data-anim="up" className="max-w-[46ch] text-[15px] leading-relaxed text-kopi-600 2xl:text-[18px]">
            Lampu anyaman, meja kayu, dan angin dari lembah. Datang sore hari kalau ingin melihat matahari turun di belakang
            perbukitan.
          </p>
        </div>

        <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:h-[min(760px,calc(100svh-290px))] lg:snap-none lg:overflow-visible lg:px-0 lg:pb-0">
          {gallery.map((g, i) => (
            <li
              key={g.src}
              data-anim="up"
              className={cx(
                'relative w-[78%] shrink-0 snap-start overflow-hidden rounded-[8px] sm:w-[46%] lg:w-auto lg:shrink lg:basis-0 lg:transition-[flex-grow] lg:duration-700 lg:ease-[cubic-bezier(0.22,1,0.36,1)]',
                open === i ? 'lg:grow-[3.4]' : 'lg:grow',
              )}
            >
              <button
                type="button"
                onMouseEnter={() => setOpen(i)}
                onFocus={() => setOpen(i)}
                onClick={() => setOpen(i)}
                aria-label={g.caption}
                aria-pressed={open === i}
                className="block aspect-[4/5] w-full lg:aspect-auto lg:h-full"
              >
                <img
                  src={g.src}
                  alt={g.alt}
                  width={640}
                  height={800}
                  loading="lazy"
                  style={{ objectPosition: g.pos }}
                  className="size-full object-cover"
                />
              </button>
              <p
                className={cx(
                  'pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgb(22_18_15/0.7),rgb(22_18_15/0))] px-4 pt-10 pb-3.5 text-[14px] font-semibold text-white transition-opacity duration-500',
                  open === i ? 'lg:opacity-100' : 'lg:opacity-0',
                )}
              >
                {g.caption}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
