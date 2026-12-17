import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { site } from '../../data/site';
import { openStatus } from '../../utils/openStatus';
import { btn, cx } from '../ui';

export const wrap = 'mx-auto w-full max-w-[1600px] px-5 sm:px-8 lg:px-12 2xl:px-16';
// Satu frame = satu layar di desktop (header 72px); HP tinggi ikut isi
export const frame = 'screen-frame relative flex flex-col justify-center py-16 lg:min-h-[calc(100svh-72px)] lg:py-12';
export const h2 = 'font-display text-[clamp(34px,4vw,72px)] font-bold leading-[1.04] tracking-[-0.025em]';
export const btnRed = cx(btn, 'rounded-[8px] bg-terakota-700 text-white hover:bg-terakota-800');

export default function Hero({ heroRef }) {
  const status = openStatus();
  const facts = [
    { value: site.rating.score, label: `${site.rating.count} ulasan Google` },
    { value: '35 menit', label: 'dari Kota Yogyakarta' },
    { value: '10–20', label: 'buka setiap hari' },
  ];

  return (
    <section
      ref={heroRef}
      className="screen-frame relative isolate flex min-h-[max(560px,calc(100svh-72px))] flex-col justify-end overflow-hidden bg-kopi-950 text-white lg:h-[calc(100svh-72px)] lg:min-h-[600px]"
    >
      <img
        src={site.photos.hero}
        alt="Balkon kayu lantai dua dengan lampu anyaman, menghadap perbukitan Patuk dan Gunung Merapi"
        width={1440}
        height={960}
        fetchPriority="high"
        data-hero-photo
        className="absolute inset-0 -z-10 size-full object-cover object-[60%_40%]"
      />
      {/* Gelap di bawah hanya untuk keterbacaan judul, foto tetap utuh di atas */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(22_18_15/0.94)_0%,rgb(22_18_15/0.6)_40%,rgb(22_18_15/0)_72%)]"
      />

      <div className={cx(wrap, 'grid gap-10 pb-10 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-16 lg:pb-14')}>
        <div>
          <p data-anim="up" className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold backdrop-blur-sm">
            <span className={cx('size-2 rounded-full', status.open ? 'bg-[#7bc47f]' : 'bg-white/50')} aria-hidden="true" />
            {status.label}
          </p>
          <h1 data-reveal className="mt-5 max-w-[19ch] font-display text-[clamp(42px,6.2vw,124px)] font-extrabold leading-[0.96] tracking-[-0.035em]">
            Wedang uwuh hangat, menghadap Merapi
          </h1>
          <p data-anim="up" className="mt-5 max-w-[48ch] text-[16px] leading-[1.65] text-white/80 2xl:max-w-[54ch] 2xl:text-[19px]">
            Kedai rempah dan masakan rumahan di perbukitan Patuk, Gunungkidul. Duduk di balkon kayu lantai dua sambil
            menunggu matahari turun.
          </p>
          <div data-anim="up" className="mt-7 flex flex-wrap gap-3">
            <Link to="/menu" className={btnRed}>
              Lihat menu
            </Link>
            <a
              href={site.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className={cx(btn, 'rounded-[8px] border border-white/35 text-white hover:bg-white hover:text-kopi-950')}
            >
              <MapPin strokeWidth={1.75} className="size-4" aria-hidden="true" />
              Rute ke kedai
            </a>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-4 border-t border-white/20 pt-5 lg:grid-cols-1 lg:gap-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          {facts.map((f) => (
            <div key={f.label} data-anim="up">
              <dt className="sr-only">{f.label}</dt>
              <dd className="font-display text-[clamp(24px,2.6vw,48px)] font-bold leading-none tabular-nums text-emas">{f.value}</dd>
              <dd className="mt-1.5 text-[12.5px] leading-snug text-white/70">{f.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
