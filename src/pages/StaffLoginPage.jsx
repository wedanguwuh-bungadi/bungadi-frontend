import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { loginStaff } from '../lib/api';
import { site } from '../data/site';
import { STAFF_HOME } from '../components/layouts';
import { Logo, btn, cx, input, panel } from '../components/ui';

export default function StaffLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('kasir1');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const session = await loginStaff({ username, password });
      const dest = location.state?.from || STAFF_HOME[session.role];
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const quickFill = (user) => {
    setUsername(user);
    setPassword('bungadi2026');
    setError('');
  };

  return (
    <div className="staff-ui min-h-dvh lg:grid lg:grid-cols-2">
      {/* Kiri: suasana asli kedai di Patuk (tampil di layar lebar) */}
      <div className="relative hidden overflow-hidden bg-kopi-950 lg:block">
        <img
          src={site.photos.hero}
          alt="Balkon kayu Wedang Uwuh Bu Ngadi menghadap perbukitan Patuk dan Merapi"
          width={1440}
          height={960}
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-kopi-950/90 via-kopi-950/30 to-transparent" />
        <div className="absolute right-10 bottom-10 left-10 text-white">
          <Logo light subtitle="Patuk, Gunungkidul" />
          <p className="mt-4 max-w-md text-[30px] font-semibold leading-tight tracking-[-0.02em] text-white">
            Sugeng rawuh. Wedang sudah ditunggu.
          </p>
          <p className="mt-2 text-sm text-white/70">{site.shortAddress}</p>
        </div>
      </div>

      {/* Kanan: formulir masuk staf */}
      <main className="flex min-h-dvh flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[420px]">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-kopi-600 hover:text-kopi-900"
          >
            <ArrowLeft strokeWidth={1.75} className="size-4" aria-hidden="true" /> Kembali ke beranda
          </Link>

          <div className="mt-6 lg:hidden">
            <Logo subtitle="Kasir & Pengelola" />
          </div>

          <div className={cx(panel, 'mt-6 p-6 sm:p-8')}>
          <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-kopi-950">
            Masuk untuk staf
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-kopi-600">
            Untuk kasir, dapur, dan pemilik. Pelanggan cukup scan QR di meja.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="staff-user" className="block text-sm font-semibold text-kopi-800">
                Nama pengguna
              </label>
              <input
                id="staff-user"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="kasir1, dapur1, atau admin"
                className={`${input} mt-1.5`}
              />
            </div>

            <div>
              <label htmlFor="staff-pass" className="block text-sm font-semibold text-kopi-800">
                Kata sandi
              </label>
              <div className="relative mt-1.5">
              <input
                id="staff-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi staf"
                className={`${input} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                aria-pressed={showPass}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-kopi-500 hover:text-kopi-950"
              >
                {showPass ? <EyeOff strokeWidth={1.75} className="size-[18px]" /> : <Eye strokeWidth={1.75} className="size-[18px]" />}
              </button>
              </div>
            </div>

            {error && (
              <p className="rounded-[10px] border border-[#f5c7c2] bg-[#fdf1f0] px-3.5 py-2.5 text-sm text-[#b42318]" role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={loading} className={cx(btn, 'w-full bg-kopi-950 text-white hover:bg-kopi-800')}>
              <KeyRound strokeWidth={1.75} className="size-4" aria-hidden="true" />
              {loading ? 'Memeriksa akun…' : 'Masuk'}
            </button>
          </form>
          </div>

          <div className="mt-4 rounded-[12px] bg-(--staff-track) p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-kopi-800">
              <ShieldCheck strokeWidth={1.75} className="size-4 text-kopi-600" aria-hidden="true" />
              Akun demo
            </p>
            <p className="mt-1 text-xs text-kopi-600">
              Sandi: <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-kopi-900">bungadi2026</code>
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button type="button" onClick={() => quickFill('kasir1')} className="min-h-[44px] rounded-[8px] bg-white px-3 text-xs font-semibold text-kopi-900 hover:bg-kopi-50">
                Isi akun kasir
              </button>
              <button type="button" onClick={() => quickFill('dapur1')} className="min-h-[44px] rounded-[8px] bg-white px-3 text-xs font-semibold text-kopi-900 hover:bg-kopi-50">
                Isi akun dapur
              </button>
              <button type="button" onClick={() => quickFill('admin')} className="min-h-[44px] rounded-[8px] bg-white px-3 text-xs font-semibold text-kopi-900 hover:bg-kopi-50">
                Isi akun pemilik
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
