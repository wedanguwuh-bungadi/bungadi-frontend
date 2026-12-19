import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearGroupMembership, getGroupMembership, subscribe } from '../lib/api';
import { markGroupCartSynced, queueGroupCart, useGroupOrder } from '../lib/group';
import { useMenu } from '../lib/hooks';
import { useSession } from '../lib/session';
import { cartKey, cartLines } from '../utils/order';

// Berjalan di semua halaman pelanggan selama HP ini anggota group order:
// keranjang lokal = pilihan anggota di server, dan pindah halaman saat dikeluarkan atau grup sudah checkout.
export default function GroupWatcher() {
  const navigate = useNavigate();
  const { cart, itemNotes, replaceCart, clearCart, addMyOrder } = useSession();
  const { data: menu } = useMenu();
  const { membership, group, me } = useGroupOrder();
  const hydratedFor = useRef(null);
  const lines = useMemo(() => (menu ? cartLines(menu, cart, itemNotes) : []), [menu, cart, itemNotes]);

  // Sekali per keanggotaan: isi keranjang dari pilihan yang sudah ada di server (reload / HP dibuka ulang)
  useEffect(() => {
    if (!menu || !me || hydratedFor.current === membership?.memberId) return;
    hydratedFor.current = membership.memberId;
    if (me.items.length === 0) {
      // Keranjang yang sudah diisi sebelum gabung ikut terkirim lewat efek di bawah
      markGroupCartSynced([]);
      return;
    }
    const nextCart = {};
    const notes = {};
    me.items.forEach((it) => {
      const item = menu.find((m) => m.id === it.menu_id);
      const choice = item?.option?.choices.find((c) => c.name.toLowerCase() === it.variant_name?.toLowerCase());
      const key = cartKey(it.menu_id, choice?.id ?? null);
      const prevQty = nextCart[key] ?? 0;
      nextCart[key] = prevQty + it.quantity;
      const list = notes[key] ?? Array.from({ length: prevQty }, () => '');
      for (let i = 0; i < it.quantity; i += 1) list.push(it.note ?? '');
      if (list.some((n) => n.trim())) notes[key] = list;
    });
    replaceCart(nextCart, notes);
    markGroupCartSynced(cartLines(menu, nextCart, notes));
  }, [menu, me, membership, replaceCart]);

  // Setiap perubahan keranjang dikirim (is_ready kembali false sampai anggota menekan "Selesai Memesan")
  useEffect(() => {
    if (!membership || hydratedFor.current !== membership.memberId || group?.status !== 'open') return;
    queueGroupCart(lines);
  }, [lines, membership, group?.status]);

  useEffect(
    () =>
      subscribe((e) => {
        const mine = getGroupMembership();
        if (!mine || e.payload?.group_code !== mine.groupCode) return;
        if (e.type === 'group:checked_out' && e.payload.order) {
          const order = e.payload.order;
          clearGroupMembership();
          clearCart();
          markGroupCartSynced([]);
          hydratedFor.current = null;
          addMyOrder(order.id);
          navigate(`/pesanan/${order.id}`, { replace: true });
        }
        if (e.type === 'group:removed' && e.payload.removed_member_id === mine.memberId) {
          clearGroupMembership();
          hydratedFor.current = null;
          navigate('/keranjang', {
            replace: true,
            state: { notice: 'Kamu dikeluarkan dari group order oleh pembuat grup. Pilihanmu tetap ada di keranjang sebagai pesanan biasa.' },
          });
        }
      }),
    [navigate, clearCart, addMyOrder],
  );

  return null;
}
