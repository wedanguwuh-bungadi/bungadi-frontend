import { useState } from 'react';
import { Users } from 'lucide-react';
import { setOrderSplit } from '../lib/api';
import { useOrders } from '../lib/hooks';
import { useSession } from '../lib/session';
import { formatRupiah } from '../utils/format';
import { cx } from './ui';

const itemSummary = (items) => items.map((it) => `${it.qty}× ${it.name}`).join(', ');

function MemberRow({ order, mine, busy, onToggle }) {
  return (
    <li className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-kopi-950">
          {order.customerName || 'Pelanggan'}
          {mine && <span className="ml-1.5 rounded-[4px] bg-kopi-100 px-1.5 py-0.5 text-[11px] font-semibold text-kopi-700">kamu</span>}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-kopi-600">{itemSummary(order.items)}</p>
        {order.paySeparately && (
          <p className="mt-0.5 text-xs text-kopi-600">
            Bayar sendiri, sebut kode <strong className="text-kopi-900">{order.code}</strong> di kasir
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="text-[14px] font-semibold tabular-nums text-kopi-950">{formatRupiah(order.total)}</span>
        {mine && (
          <button
            type="button"
            disabled={busy}
            onClick={onToggle}
            className="min-h-[36px] rounded-[6px] border border-kopi-200 bg-kertas px-2.5 text-xs font-semibold text-kopi-800 hover:bg-kopi-50 disabled:opacity-60"
          >
            {busy ? 'Menyimpan…' : order.paySeparately ? 'Ikut grup' : 'Bayar sendiri'}
          </button>
        )}
      </div>
    </li>
  );
}

// Pesanan semua HP di satu meja yang belum dibayar, diperbarui langsung lewat socket.
// Anggota bisa ikut tagihan grup (dibayar sekali oleh satu orang) atau memisah untuk bayar sendiri.
export default function TableGroupBill({ className }) {
  const { table, myOrderIds } = useSession();
  const { data: orders } = useOrders();
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  if (!table || !orders) return null;
  const unpaid = orders
    .filter(
      (o) =>
        o.tableCode === table.code && o.orderType === 'meja' && o.status !== 'dibatalkan' && o.paymentStatus !== 'lunas',
    )
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  if (unpaid.length === 0) return null;

  const group = unpaid.filter((o) => !o.paySeparately);
  const solo = unpaid.filter((o) => o.paySeparately);
  const groupTotal = group.reduce((n, o) => n + o.total, 0);

  const toggle = async (order) => {
    setBusyId(order.id);
    setError('');
    try {
      await setOrderSplit(order.id, !order.paySeparately);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const row = (o) => (
    <MemberRow key={o.id} order={o} mine={myOrderIds.includes(o.id)} busy={busyId === o.id} onToggle={() => toggle(o)} />
  );

  return (
    <section aria-label={`Tagihan ${table.name}`} className={cx('rounded-[8px] border border-kopi-200 bg-kertas', className)}>
      <div className="flex items-start gap-3 rounded-t-[8px] bg-[#fdf4e7] px-4 py-3.5 text-[#7c3c09]">
        <Users strokeWidth={1.75} className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-semibold">{group.length > 0 ? `Tagihan grup ${table.name}` : `Belum dibayar di ${table.name}`}</h2>
            {group.length > 0 && <p className="text-[20px] font-bold tabular-nums text-kopi-950">{formatRupiah(groupTotal)}</p>}
          </div>
          <p className="mt-1 text-[13px] leading-relaxed">
            {group.length > 0
              ? `${group.length} pesanan belum dibayar. Cukup satu orang ke kasir dan sebut ${table.name}, semua pesanan grup langsung lunas lalu dibuat.`
              : 'Tidak ada tagihan grup. Pesanan di bawah dibayar masing-masing di kasir.'}
          </p>
        </div>
      </div>

      {group.length > 0 && <ul className="divide-y divide-kopi-100 px-4">{group.map(row)}</ul>}

      {solo.length > 0 && (
        <div className="border-t border-kopi-200 px-4 pt-3">
          <h3 className="text-xs font-semibold text-kopi-600">Bayar sendiri</h3>
          <ul className="divide-y divide-kopi-100">{solo.map(row)}</ul>
        </div>
      )}

      {error && (
        <p className="px-4 pb-3 text-xs font-medium text-[#b42318]" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
