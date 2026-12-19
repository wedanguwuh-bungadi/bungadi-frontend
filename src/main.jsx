import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { SessionProvider } from './lib/session';
import { AdminLayout, CustomerLayout, KasirLayout, RequireTable } from './components/layouts';
import NotFoundPage from './pages/NotFoundPage';
import { ScanPage, TableEntryPage } from './pages/customer/TablePages';
import MenuPage from './pages/customer/MenuPage';
import CartPage from './pages/customer/CartPage';
import PaymentPage from './pages/customer/PaymentPage';
import { MyOrdersPage, OrderStatusPage } from './pages/customer/OrderPages';
import { GroupJoinPage } from './pages/customer/GroupPages';
import { Loading } from './components/ui';

// Halaman pelanggan sengaja tetap satu berkas: saat sinyal jelek, pindah ke keranjang/bayar tidak perlu mengunduh lagi.
// Sisanya diunduh saat dibuka.
const LandingPage = lazy(() => import('./pages/LandingPage'));
const CashierPage = lazy(() => import('./pages/staff/CashierPage'));
const KitchenPage = lazy(() => import('./pages/staff/KitchenPage'));
const SummaryPage = lazy(() => import('./pages/admin/SummaryPage'));
const MenuAdminPage = lazy(() => import('./pages/admin/MenuAdminPage'));
const TablesPage = lazy(() => import('./pages/admin/TablesPage'));
const TransactionsPage = lazy(() => import('./pages/admin/TransactionsPage'));
const DemoPage = lazy(() => import('./pages/DemoPage'));
const StaffLoginPage = lazy(() => import('./pages/StaffLoginPage'));

// Setelah deploy baru, berkas halaman versi lama hilang: muat ulang supaya memakai versi terbaru
window.addEventListener('vite:preloadError', () => navigator.onLine && window.location.reload());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SessionProvider>
      <BrowserRouter>
        <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/demo" element={<DemoPage />} />
          <Route path="/masuk" element={<StaffLoginPage />} />

          {/* Pelanggan: /menu terbuka untuk umum; keranjang & pembayaran wajib scan QR meja */}
          <Route element={<CustomerLayout />}>
            <Route path="/pesan" element={<ScanPage />} />
            <Route path="/meja/:code" element={<TableEntryPage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/grup/:code" element={<GroupJoinPage />} />
            <Route element={<RequireTable />}>
              <Route path="/keranjang" element={<CartPage />} />
              <Route path="/pembayaran" element={<PaymentPage />} />
            </Route>
            <Route path="/pesanan" element={<MyOrdersPage />} />
            <Route path="/pesanan/:id" element={<OrderStatusPage />} />
          </Route>

          {/* Staf: kasir (antrean + catat pesanan) terpisah dari admin pemilik */}
          <Route element={<KasirLayout />}>
            <Route path="/kasir" element={<CashierPage />} />
            <Route path="/dapur" element={<KitchenPage />} />
          </Route>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<SummaryPage />} />
            <Route path="/admin/transaksi" element={<TransactionsPage />} />
            <Route path="/admin/menu" element={<MenuAdminPage />} />
            <Route path="/admin/meja" element={<TablesPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </SessionProvider>
  </StrictMode>,
);
