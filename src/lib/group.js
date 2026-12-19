import { useCallback, useEffect, useState } from 'react';
import { clearGroupMembership, getGroupMembership, getGroupOrder, saveMyGroupItems, subscribe } from './api';
import { expandOrderItems } from '../utils/order';

// Snapshot group order milik HP ini, ikut berubah lewat socket `group_order:updated`
export function useGroupOrder() {
  const [membership, setMembership] = useState(getGroupMembership);
  const [state, setState] = useState({ group: null, loading: Boolean(membership), error: '' });

  const load = useCallback(() => {
    const mine = getGroupMembership();
    setMembership(mine);
    if (!mine) {
      setState({ group: null, loading: false, error: '' });
      return;
    }
    getGroupOrder(mine.groupCode)
      .then((group) => {
        // Token tidak dikenali lagi (dikeluarkan host) atau sesi sudah ditutup
        if (!group.current_member || group.status === 'cancelled' || group.status === 'expired') {
          clearGroupMembership();
          return;
        }
        setState({ group, loading: false, error: '' });
      })
      .catch((err) => {
        if (err.status === 404) clearGroupMembership();
        else setState((s) => ({ ...s, loading: false, error: err.message }));
      });
  }, []);

  useEffect(() => {
    load();
    return subscribe((e) => {
      if (e.type !== 'group') return;
      const mine = getGroupMembership();
      if (e.payload?.group_code && e.payload.group_code === mine?.groupCode) {
        // Host membatalkan sesi: kembali ke pesanan biasa
        if (e.payload.status === 'cancelled' || e.payload.status === 'expired') {
          clearGroupMembership();
          return;
        }
        setMembership(mine);
        setState({ group: e.payload, loading: false, error: '' });
      } else if (!e.payload) {
        load();
      }
    });
  }, [load]);

  const group = membership ? state.group : null;
  const me = group?.members.find((m) => m.id === membership?.memberId) ?? null;
  return { membership, group, me, loading: state.loading, error: state.error, reload: load };
}

// ---------- Sinkron keranjang anggota ke server (PUT /my-items) ----------

let timer = null;
let lastSig = null;

const toItems = (lines) =>
  expandOrderItems(lines).map((l) => ({ menuId: l.menuId, choice: l.choice, qty: l.qty, note: l.note }));
const signature = (lines) => JSON.stringify(toItems(lines));

// Tandai isi keranjang ini sudah sama dengan server, supaya tidak dikirim ulang
export const markGroupCartSynced = (lines) => {
  lastSig = signature(lines);
};

// Kirim pilihan setelah anggota berhenti mengubah keranjang sebentar
export function queueGroupCart(lines) {
  if (signature(lines) === lastSig) return;
  clearTimeout(timer);
  timer = setTimeout(() => flushGroupCart(lines).catch(() => {}), 600);
}

// Kirim sekarang (mis. sebelum menekan "Selesai Memesan") agar tidak tertimpa kiriman tertunda
export async function flushGroupCart(lines) {
  clearTimeout(timer);
  if (signature(lines) === lastSig) return;
  lastSig = signature(lines);
  await saveMyGroupItems(toItems(lines));
}
