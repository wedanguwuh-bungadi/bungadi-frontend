import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { MapPin, Star } from 'lucide-react';
import { site, whatsappUrl } from '../../data/site';
import { openStatus } from '../../utils/openStatus';
import { sunsetWib } from '../../utils/sunset';
import { InstagramIcon, cx } from '../ui';
import { btnRed, frame, h2, wrap } from './Hero';

export function Sunset() {
  const ref = useRef(null);
  const time = sunsetWib();

  // Momen besar halaman: foto Merapi mendekat pelan mengikuti scroll
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const tween = gsap.fromTo(
      ref.current.querySelector('img'),
      { scale: 1.22 },
      { scale: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom bottom', scrub: true } },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <section
      id="senja"
      ref={ref}
      className="screen-frame relative isolate flex min-h-[max(560px,calc(100svh-72px))] flex-col justify-end overflow-hidden bg-kopi-950 text-white lg:h-[calc(100svh-72px)]"
    >
      <img
        src={site.photos.hero}
        alt="Pemandangan perbukitan Patuk dan Gunung Merapi dari balkon kedai menjelang sore"
        width={1440}
        height={960}
        loading="lazy"
        className="absolute inset-0 -z-10 size-full object-cover object-[78%_30%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(22_18_15/0.88)_0%,rgb(22_18_15/0.45)_55%,rgb(22_18_15/0.1)_100%)]"
      />
      <div className={cx(wrap, 'pb-12 lg:pb-16')}>
        <h2 data-anim="up" className="text-[15px] font-semibold text-emas 2xl:text-[18px]">Matahari terbenam hari ini di Patuk</h2>
        <p data-anim="up" className="mt-2 font-display text-[clamp(104px,17vw,300px)] font-extrabold leading-[0.82] tracking-[-0.05em] tabular-nums">
          {time}
        </p>
        <p data-anim="up" className="mt-3 text-[14px] text-white/65">WIB, dihitung otomatis setiap hari</p>
        <p data-anim="up" className="mt-7 max-w-[44ch] text-[17px] leading-[1.65] text-white/85 2xl:text-[20px]">
          Langit paling bagus sekitar setengah jam sebelumnya. Datang lebih awal supaya kebagian meja di balkon dan wedangnya
          masih hangat waktu langit berubah jingga.
        </p>
        <a href={site.mapsUrl} target="_blank" rel="noreferrer" className={cx(btnRed, 'mt-8')} data-anim="up">
          <MapPin strokeWidth={1.75} className="size-4" aria-hidden="true" />
          Rute ke kedai
        </a>
      </div>
    </section>
  );
}

export function Visit() {
  const status = openStatus();
  return (
    <section id="kunjungi" className={cx(frame, 'bg-kopi-50')}>
      <div className={wrap}>
        <h2 data-reveal className={cx(h2, 'text-kopi-950')}>
          Mampir ke kedai
        </h2>
        <div className="mt-8 grid gap-3 lg:h-[min(760px,calc(100svh-264px))] lg:grid-cols-[1.4fr_1fr] lg:grid-rows-[auto_1fr]">
          <div data-anim="clip" className="relative min-h-[320px] overflow-hidden rounded-[8px] bg-kopi-100 lg:row-span-2 lg:min-h-0">
            <iframe
              title="Peta lokasi Wedang Uwuh Bu Ngadi di Patuk, Gunungkidul"
              src={site.mapsEmbed}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 size-full border-0"
            />
          </div>

          <div data-anim="up" className="rounded-[8px] bg-kopi-950 p-6 text-white lg:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-[22px] font-bold">Jam buka</h3>
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-white/85">
                <span className={cx('size-2 rounded-full', status.open ? 'bg-[#7bc47f]' : 'bg-white/45')} aria-hidden="true" />
                {status.label}
              </span>
            </div>
            <dl className="mt-4 space-y-2.5 text-[15px]">
              {site.hours.map((h) => (
                <div key={h.day} className="flex justify-between gap-4">
                  <dt className="text-white/70">{h.day}</dt>
                  <dd className="font-semibold tabular-nums">{h.time}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4">
                <dt className="text-white/70">WhatsApp</dt>
                <dd>
                  <a
                    href={whatsappUrl('Halo Bu Ngadi, saya mau tanya soal kedai.')}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold tabular-nums text-emas underline-offset-4 hover:underline"
                  >
                    {site.whatsappDisplay}
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          <div data-anim="up" className="flex flex-col justify-between gap-6 rounded-[8px] bg-kertas p-6 lg:p-7">
            <div>
              <p className="text-[15px] font-semibold text-kopi-950">{site.shortAddress}</p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-kopi-600">
                Sekitar 35 menit dari Kota Yogyakarta, naik ke arah Patuk lalu ikuti jalur Patuk–Tawang.
              </p>
              <a
                href={site.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-kopi-800 underline-offset-4 hover:underline"
              >
                <Star strokeWidth={1.75} className="size-4 fill-[#e3a13b] text-[#e3a13b]" aria-hidden="true" />
                {site.rating.score} dari {site.rating.count} ulasan Google
              </a>
            </div>
            <a href={site.mapsUrl} target="_blank" rel="noreferrer" className={cx(btnRed, 'w-full')}>
              <MapPin strokeWidth={1.75} className="size-4" aria-hidden="true" />
              Buka rute di Google Maps
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  const links = [
    { label: 'Instagram', text: `@${site.instagram}`, href: site.instagramUrl, icon: true },
    { label: 'WhatsApp', text: site.whatsappDisplay, href: whatsappUrl('Halo Bu Ngadi, saya mau tanya soal kedai.') },
  ];
  return (
    <footer className="bg-kopi-950 pt-14 text-white/70">
      <div className={cx(wrap, 'grid gap-10 md:grid-cols-[1fr_auto] md:items-end')}>
        <div className="flex items-start gap-4">
          <img src={site.logo} alt="" width={56} height={56} loading="lazy" className="size-14 shrink-0 rounded-[10px] mix-blend-lighten" />
          <div>
            <p className="font-display text-[20px] font-bold text-white">{site.name}</p>
            <p className="mt-1.5 max-w-[42ch] text-[14px] leading-relaxed">{site.address}</p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-10 gap-y-3 text-[14px]">
          {links.map((l) => (
            <li key={l.label}>
              <span className="block text-[12px] text-white/50">{l.label}</span>
              <a
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-white hover:text-emas"
              >
                {l.icon && <InstagramIcon className="size-4" />}
                {l.text}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className={cx(wrap, 'mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-4 text-[12px]')}>
        <p>© 2026 Wedang Uwuh Bu Ngadi, Patuk, Gunungkidul</p>
        <div className="flex gap-5">
          <Link to="/masuk" className="inline-flex min-h-[44px] items-center hover:text-white">
            Masuk staf
          </Link>
          <Link to="/demo" className="inline-flex min-h-[44px] items-center hover:text-white">
            Ruang uji
          </Link>
        </div>
      </div>
    </footer>
  );
}
