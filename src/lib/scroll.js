// Port dari ~/ui-library/scroll/lenis-gsap-scroll.ts: Lenis + berhenti per .screen-frame (desktop) + judul per kata.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import Snap from 'lenis/snap';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const HEADER_HEIGHT = 72;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initScroll() {
  if (reducedMotion()) return () => {};

  const lenis = new Lenis({ autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  const desktop = window.matchMedia('(min-width: 1024px) and (min-height: 700px)').matches;
  const snap = desktop ? new Snap(lenis, { type: 'proximity' }) : null;
  let removers = [];
  const placeSnaps = () => {
    if (!snap) return;
    removers.forEach((remove) => remove());
    removers = [...document.querySelectorAll('.screen-frame')].map((el) =>
      snap.add(Math.max(0, el.getBoundingClientRect().top + window.scrollY - HEADER_HEIGHT)),
    );
    // Titik paling bawah juga, supaya footer (lebih pendek dari satu layar) tidak ditarik balik ke frame terakhir
    removers.push(snap.add(document.documentElement.scrollHeight - window.innerHeight));
  };
  // Hitung ulang tiap tinggi halaman berubah (gambar & font selesai dimuat)
  const resizeObserver = new ResizeObserver(placeSnaps);
  resizeObserver.observe(document.body);

  const onAnchorClick = (e) => {
    const link = e.target?.closest?.('a[href^="#"]');
    const target = link && link.hash.length > 1 ? document.querySelector(link.hash) : null;
    if (!link || !target) return;
    e.preventDefault();
    snap?.stop();
    const top = target.getBoundingClientRect().top + window.scrollY - HEADER_HEIGHT;
    lenis.scrollTo(top, { onComplete: () => snap?.start() });
    history.replaceState(null, '', link.hash);
  };
  document.addEventListener('click', onAnchorClick);

  return () => {
    document.removeEventListener('click', onAnchorClick);
    resizeObserver.disconnect();
    snap?.destroy();
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
}

// Animasi masuk tiap frame: [data-anim="up"] naik bertahap, [data-anim="clip"] foto terbuka dari bawah. Sekali saja per frame.
export function revealFrames() {
  if (reducedMotion()) return () => {};
  // context + revert: kill() saja meninggalkan opacity 0, lalu effect kedua (StrictMode) menganimasikan 0→0
  const ctx = gsap.context(() => {
    document.querySelectorAll('.screen-frame').forEach((frame) => {
      const up = frame.querySelectorAll('[data-anim="up"]');
      const clip = frame.querySelectorAll('[data-anim="clip"]');
      const tl = gsap.timeline({ scrollTrigger: { trigger: frame, start: 'top 72%', once: true } });
      if (clip.length) {
        tl.fromTo(clip, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power3.out', stagger: 0.1 }, 0);
      }
      if (up.length) tl.from(up, { y: 36, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0.15);
    });
  });
  return () => ctx.revert();
}

export function revealWords(elements) {
  if (reducedMotion()) return () => {};
  const ctx = gsap.context(() => {
    elements.forEach((el) => {
      const split = SplitText.create(el, { type: 'words', mask: 'words' });
      gsap.from(split.words, {
        yPercent: 110,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 85%' },
      });
    });
  });
  return () => ctx.revert();
}
