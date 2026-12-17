import { Link } from 'react-router-dom';
import { btnPrimary, btnSecondary, Logo } from '../components/ui';

export default function NotFoundPage() {
  return (
    <main className="tamu-ui flex min-h-dvh flex-col items-center justify-center bg-kopi-50 px-5 text-center">
      <Logo />
      <div className="mt-8 w-full max-w-[420px]">
        <h1 className="font-display text-[36px] leading-[1.05] text-kopi-950">Halaman tidak ditemukan</h1>
        <p className="mt-3 text-sm leading-relaxed text-kopi-600">
          Alamatnya mungkin sudah berubah. Kembali ke beranda atau langsung lihat menu kedai.
        </p>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className={btnPrimary}>
          Ke beranda
        </Link>
        <Link to="/menu" className={btnSecondary}>
          Lihat menu
        </Link>
      </div>
    </main>
  );
}
