import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import gsap from 'gsap';
import { site } from '../data/site';
import { initScroll, revealFrames, revealWords } from '../lib/scroll';
import { cx } from '../components/ui';
import Hero, { btnRed, wrap } from '../components/landing/Hero';
import { Gallery, MenuBoard, Story } from '../components/landing/sections';
import { SiteFooter, Sunset, Visit } from '../components/landing/visit';

const nav = [
  { href: '#cerita', label: 'Cerita' },
  { href: '#menu', label: 'Menu' },
  { href: '#suasana', label: 'Suasana' },
  { href: '#senja', label: 'Senja' },
  { href: '#kunjungi', label: 'Lokasi' },
];

export default function LandingPage() {
  const heroRef = useRef(null);
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const stopScroll = initScroll();
    const stopReveal = revealWords([...document.querySelectorAll('[data-reveal]')]);
    const stopFrames = revealFrames();
    // Satu momen pembuka: foto balkon mengendur pelan dari sedikit lebih dekat
    const intro = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? null
      : gsap.fromTo('[data-hero-photo]', { scale: 1.06 }, { scale: 1, duration: 1.8, ease: 'power2.out' });
    const io = new IntersectionObserver(([entry]) => setPastHero(!entry.isIntersecting), { threshold: 0.15 });
    io.observe(heroRef.current);
    return () => {
      io.disconnect();
      intro?.kill();
      stopReveal();
      stopFrames();
      stopScroll();
    };
  }, []);

  return (
    <div className="tamu-ui min-h-dvh text-kopi-900">
      <header className="sticky top-0 z-40 bg-kopi-950 text-white">
        <div className={cx(wrap, 'flex h-[72px] items-center justify-between gap-4')}>
          <Link to="/" aria-label="Beranda Wedang Uwuh Bu Ngadi" className="flex min-w-0 items-center gap-3">
            <img src={site.logo} alt="" width={44} height={44} className="size-11 shrink-0 rounded-[8px] mix-blend-lighten" />
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-[18px] font-bold">Bu Ngadi</span>
              <span className="block truncate text-[12px] text-white/60">Wedang uwuh, Patuk</span>
            </span>
          </Link>
          <nav aria-label="Navigasi beranda" className="hidden items-center gap-8 lg:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="py-3 text-[14px] font-medium text-white/70 transition-colors hover:text-white">
                {n.label}
              </a>
            ))}
          </nav>
          <Link to="/menu" className={cx(btnRed, 'min-h-[44px] shrink-0 px-4')}>
            Lihat menu
          </Link>
        </div>
      </header>

      <main>
        <Hero heroRef={heroRef} />
        <Story />
        <MenuBoard />
        <Gallery />
        <Sunset />
        <Visit />
      </main>
      <SiteFooter />

      {/* HP/tablet: rute selalu terjangkau setelah hero lewat */}
      <div
        className={cx(
          'fixed inset-x-3 bottom-3 z-40 transition-all duration-300 lg:hidden',
          pastHero ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
        )}
      >
        <a
          href={site.mapsUrl}
          target="_blank"
          rel="noreferrer"
          tabIndex={pastHero ? 0 : -1}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-[10px] bg-kopi-950 text-[15px] font-semibold text-white shadow-lift"
        >
          <MapPin strokeWidth={1.75} className="size-4 text-emas" aria-hidden="true" />
          Rute ke kedai
        </a>
      </div>
    </div>
  );
}
