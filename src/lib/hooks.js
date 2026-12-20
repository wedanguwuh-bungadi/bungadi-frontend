import { useCallback, useEffect, useState } from 'react';
import * as api from './api';

// Ambil data dari api lalu muat ulang otomatis saat ada perubahan bertipe `types` ("orders|menu")
// pollMs: muat ulang berkala, untuk data yang berubah karena waktu (pesanan batal setelah 1 jam)
function useLiveData(load, types, pollMs) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });

  const reload = useCallback(() => {
    load()
      .then((data) => setState({ data, loading: false, error: '' }))
      .catch((err) => setState((s) => ({ ...s, loading: false, error: err.message })));
  }, [load]);

  useEffect(() => {
    reload();
    return api.subscribe((event) => {
      if (types.split('|').includes(event.type)) reload();
    });
  }, [reload, types]);

  useEffect(() => {
    if (!pollMs) return undefined;
    const id = setInterval(reload, pollMs);
    return () => clearInterval(id);
  }, [reload, pollMs]);

  return { ...state, reload };
}

export const useMenu = () => useLiveData(api.getMenu, 'menu');
export const useTables = () => useLiveData(api.getTables, 'tables');
export const useSettings = () => useLiveData(api.getSettings, 'settings');
export const useOrders = () => useLiveData(api.getOrders, 'orders', 60000);
export function useTransactions(from, to) {
  const key = `${from}_${to}`;
  const load = useCallback(() => api.getTransactions(from, to).then((rows) => ({ key, rows })), [from, to, key]);
  const { data, ...rest } = useLiveData(load, 'orders');
  // pending: data yang tampil masih milik rentang sebelumnya
  return { ...rest, data: data?.rows ?? null, pending: data?.key !== key };
}
export const useBestSellers = () => useLiveData(api.getBestSellers, 'orders|menu');

export function useOrder(id) {
  const load = useCallback(() => api.getOrder(id), [id]);
  return useLiveData(load, 'orders', 60000);
}

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

// Waktu sekarang yang diperbarui berkala, untuk teks "5 mnt lalu"
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
