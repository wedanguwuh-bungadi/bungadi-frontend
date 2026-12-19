import { createContext, useContext, useEffect, useState } from 'react';
import { normalizeNotes } from '../utils/order';

// Sesi pelanggan di HP: meja hasil scan QR, keranjang + catatan per item, nama pemesan, catatan umum, dan riwayat pesanan.
const STORAGE_KEY = 'bungadi.v3.session';
const SESSION_HOURS = 6;

const emptySession = {
  table: null,
  startedAt: null,
  cart: {},
  itemNotes: {},
  customerName: '',
  myOrderIds: [],
};

function loadSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    const expired = Date.now() - new Date(saved?.startedAt).getTime() > SESSION_HOURS * 3600000;
    return saved && !expired ? { ...emptySession, ...saved } : emptySession;
  } catch {
    return emptySession;
  }
}

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Tetap berjalan pada mode privat
    }
  }, [session]);

  const update = (change) => setSession((s) => ({ ...s, ...change(s) }));

  const value = {
    ...session,
    cartCount: Object.values(session.cart).reduce((sum, qty) => sum + qty, 0),
    setTable: (table) =>
      update((s) => ({
        table,
        startedAt: new Date().toISOString(),
        cart: s.table?.code === table.code ? s.cart : {},
        itemNotes: s.table?.code === table.code ? s.itemNotes : {},
      })),
    setQty: (key, qty) =>
      update((s) => {
        const cart = { ...s.cart };
        const itemNotes = { ...s.itemNotes };
        if (qty > 0) {
          cart[key] = qty;
          const prev = normalizeNotes(itemNotes[key]);
          if (prev.length > qty) {
            const trimmed = prev.slice(0, qty);
            if (trimmed.some((n) => n.trim())) itemNotes[key] = trimmed;
            else delete itemNotes[key];
          }
        } else {
          delete cart[key];
          delete itemNotes[key];
        }
        return { cart, itemNotes };
      }),
    setItemNote: (key, note, index = 0) =>
      update((s) => {
        const itemNotes = { ...s.itemNotes };
        const qty = Math.max(1, s.cart[key] ?? 1);
        const list = Array.from({ length: qty }, (_, i) => normalizeNotes(itemNotes[key])[i] ?? '');
        list[index] = note ?? '';
        if (list.some((n) => n.trim())) itemNotes[key] = list;
        else delete itemNotes[key];
        return { itemNotes };
      }),
    addItems: (items) =>
      update((s) => {
        const cart = { ...s.cart };
        const itemNotes = { ...s.itemNotes };
        items.forEach(({ key, qty, note, notes }) => {
          const prevQty = cart[key] ?? 0;
          cart[key] = prevQty + qty;
          const prevList = Array.from({ length: prevQty }, (_, i) => normalizeNotes(itemNotes[key])[i] ?? '');
          const incoming = Array.isArray(notes)
            ? Array.from({ length: qty }, (_, i) => (notes[i] ?? '').trim())
            : Array.from({ length: qty }, () => (note ?? '').trim());
          const combined = [...prevList, ...incoming];
          if (combined.some((n) => n.trim())) itemNotes[key] = combined;
        });
        return { cart, itemNotes };
      }),
    clearCart: () => update(() => ({ cart: {}, itemNotes: {} })),
    // Isi ulang keranjang dari pilihan yang tersimpan di server (group order di HP lain/reload)
    replaceCart: (cart, itemNotes = {}) => update(() => ({ cart, itemNotes })),
    setCustomerName: (customerName) => update(() => ({ customerName })),
    addMyOrder: (id) =>
      update((s) => ({
        myOrderIds: s.myOrderIds.includes(id) ? s.myOrderIds : [id, ...s.myOrderIds],
      })),
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
