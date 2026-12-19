import { Suspense } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ExternalLink, LayoutDashboard, LogOut, QrCode, Receipt, UtensilsCrossed } from 'lucide-react';
import { useOnline } from '../lib/hooks';
import { useSession } from '../lib/session';
import { getStaffSession, logoutStaff } from '../lib/api';
import { Loading, OfflineBanner, cx } from './ui';

// Tampilan pelanggan: penuh di HP; di tablet/laptop halaman menu melebar jadi grid, halaman lain kolom 640px
export function CustomerLayout() {
  const online = useOnline();
  const wide = useLocation().pathname === '/menu';
  return (
    <div className="tamu-ui min-h-dvh sm:px-5 sm:py-5 lg:px-8">
      <div className={cx('mx-auto min-h-dvh bg-kertas sm:min-h-[calc(100dvh-2.5rem)] sm:overflow-clip sm:rounded-[12px] sm:border sm:border-kopi-200 sm:shadow-soft', wide ? 'max-w-[1240px]' : 'max-w-[640px]')}>
        <OfflineBanner online={online} />
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// Halaman keranjang & pembayaran wajib memiliki meja aktif dari scan QR
export function RequireTable() {
  const { table } = useSession();
  return table ? <Outlet /> : <Navigate to="/pesan" replace />;
}

const adminNav = [
  { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/transaksi', label: 'Transaksi', icon: Receipt },
  { to: '/admin/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/admin/meja', label: 'Meja & QR', short: 'Meja', icon: QrCode },
];

// Tiga akun terpisah: tiap peran hanya bisa membuka layarnya sendiri
export const STAFF_HOME = { kasir: '/kasir', dapur: '/dapur', admin: '/admin' };

// Kasir & dapur: tanpa sidebar, bar atas ada di halamannya
export function KasirLayout() {
  const online = useOnline();
  const location = useLocation();
  const staff = getStaffSession();
  if (!staff) return <Navigate to="/masuk" replace state={{ from: location.pathname }} />;
  const home = STAFF_HOME[staff.role];
  if (location.pathname !== home) return <Navigate to={home} replace />;
  return (
    <div className="staff-ui min-h-dvh">
      <div className="no-print">
        <OfflineBanner online={online} />
      </div>
      <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
    </div>
  );
}

// Pemilik saja; akun lain dialihkan ke layarnya sendiri
export function AdminLayout() {
  const online = useOnline();
  const location = useLocation();
  const navigate = useNavigate();
  const staff = getStaffSession();

  if (!staff) return <Navigate to="/masuk" replace state={{ from: location.pathname }} />;
  if (staff.role !== 'admin') return <Navigate to={STAFF_HOME[staff.role]} replace />;

  const handleLogout = () => {
    logoutStaff();
    navigate('/masuk', { replace: true });
  };

  return (
    <div className="staff-ui min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="no-print bg-kopi-950 text-kopi-200 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-3 lg:py-5">
        <div className="flex items-center justify-between px-4 py-3 lg:px-2 lg:pt-0 lg:pb-6">
          <Link to="/" aria-label="Ke halaman utama kedai" className="flex items-center gap-2.5">
            <img src="/images/logo-bungadi.webp" alt="" width={36} height={36} className="size-9 rounded-[8px] ring-1 ring-emas/30" />
            <span className="leading-tight">
              <span className="block text-[15px] font-semibold text-white">Bu Ngadi</span>
              <span className="block text-[12px] text-kopi-300">Panel pemilik</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="grid size-[44px] place-items-center rounded-[8px] text-kopi-300 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Keluar"
          >
            <LogOut strokeWidth={1.75} className="size-5" />
          </button>
        </div>

        <nav aria-label="Navigasi admin" className="flex border-t border-white/10 px-2 lg:flex-col lg:gap-0.5 lg:border-t-0 lg:px-0">
          {adminNav.map(({ to, label, short, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'relative flex min-h-[48px] flex-1 items-center justify-center gap-1.5 px-1 text-[13px] font-medium transition-colors lg:flex-none lg:justify-start lg:gap-3 lg:rounded-[8px] lg:px-3 lg:text-[14px]',
                  'after:absolute after:inset-x-3 after:bottom-0 after:h-[2px] lg:after:inset-x-auto lg:after:inset-y-3 lg:after:left-0 lg:after:h-auto lg:after:w-[3px] lg:after:rounded-full',
                  isActive
                    ? 'text-white after:bg-emas lg:bg-white/[0.07]'
                    : 'text-kopi-300 hover:text-white lg:hover:bg-white/[0.04]',
                )
              }
            >
              <Icon strokeWidth={1.75} className="size-[18px] shrink-0" aria-hidden="true" />
              <span className="lg:hidden">{short ?? label}</span>
              <span className="hidden lg:inline">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden border-t border-white/10 pt-4 lg:block">
          <Link
            to="/menu"
            target="_blank"
            className="flex min-h-[44px] items-center gap-3 rounded-[8px] px-3 text-[13px] font-medium text-kopi-300 hover:bg-white/[0.04] hover:text-white"
          >
            <ExternalLink strokeWidth={1.75} className="size-[18px]" aria-hidden="true" /> Menu pelanggan
          </Link>
          <div className="mt-3 flex items-center justify-between gap-2 px-3">
            <p className="min-w-0 truncate text-[13px] font-semibold text-white">{staff.name}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="grid size-[40px] shrink-0 place-items-center rounded-[8px] text-kopi-300 hover:bg-white/5 hover:text-white"
              aria-label="Keluar"
            >
              <LogOut strokeWidth={1.75} className="size-[18px]" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0">
        <div className="no-print sticky top-0 z-30">
          <OfflineBanner online={online} />
        </div>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
