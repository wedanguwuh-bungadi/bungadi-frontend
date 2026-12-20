// Adapter ke bungadi-backend (Express + Socket.io). Bentuk data diubah ke model yang dipakai halaman,
// jadi halaman tidak perlu tahu field snake_case dari server.
import { io } from 'socket.io-client';
import { categoryDefaultImage, initialMenu, initialTables } from '../data/menu';
import { dayKey, shiftDay } from '../utils/dailyReport';
import { cancelIfUnpaid } from '../utils/order';
import { getSettings, saveSettings } from './mockApi';

export { getSettings, saveSettings };

// Di Vercel lewat domain sendiri (rewrite di vercel.json), karena CORS server hanya mengizinkan satu domain
const BASE = location.hostname.endsWith('.vercel.app') ? '/api/v1' : import.meta.env.VITE_API_URL;
const STAFF_AUTH_KEY = 'bungadi.v5.staffAuth';
const CUSTOMER_SESSION_KEY = 'bungadi.v3.session';

// ---------- Realtime ----------

const listeners = new Set();
const joined = new Map(); // room customer yang perlu di-join ulang saat reconnect
let socket = null;

function emit(type, payload) {
  listeners.forEach((fn) => fn({ type, payload }));
}

function connectSocket() {
  socket?.disconnect();
  socket = io(new URL(BASE, location.origin).origin, { auth: { token: getStaffSession()?.token } });
  socket.on('connect', () => {
    joined.forEach((payload, event) => socket.emit(event.split('|')[0], payload));
    emit('orders'); // ambil ulang yang mungkin terlewat saat terputus
    emit('group');
  });
  ['order:created', 'order:paid', 'order:status_updated', 'payment:status_updated'].forEach((e) =>
    socket.on(e, () => emit('orders')),
  );
  socket.on('menu:availability_updated', () => emit('menu'));
  socket.on('group_order:updated', (group) => emit('group', group));
  socket.on('group_order:member_removed', (p) => emit('group:removed', p));
  socket.on('group_order:checked_out', (p) => emit('group:checked_out', p));
}

function join(event, payload) {
  const key = `${event}|${JSON.stringify(payload)}`;
  if (joined.has(key)) return;
  joined.set(key, payload);
  socket?.connected && socket.emit(event, payload);
}

export function subscribe(fn) {
  if (!socket) connectSocket();
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ---------- HTTP ----------

async function req(path, { method = 'GET', body, headers } = {}) {
  if (method !== 'GET' && !navigator.onLine) {
    throw new Error('Koneksi internet terputus. Pesanan belum terkirim — coba lagi setelah sinyal kembali.');
  }
  const token = getStaffSession()?.token;
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Server belum bisa dihubungi. Coba lagi sebentar lagi.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.status !== 'success') {
    if (res.status === 401 && token) logoutStaff();
    const err = new Error(json?.errors?.[0]?.message || json?.message || 'Server sedang bermasalah. Coba lagi.');
    err.status = res.status;
    err.fields = (json?.errors ?? []).map((e) => e.field);
    throw err;
  }
  return json.data;
}

const list = (d, key) => (Array.isArray(d) ? d : (d?.[key] ?? []));

// ---------- Autentikasi staf (JWT) ----------

export function getStaffSession() {
  try {
    return JSON.parse(sessionStorage.getItem(STAFF_AUTH_KEY));
  } catch {
    return null;
  }
}

export async function loginStaff({ username, password }) {
  const data = await req('/auth/login', {
    method: 'POST',
    body: { username: username?.trim().toLowerCase(), password: password?.trim() },
  });
  const session = { ...data.user, token: data.token, loggedInAt: new Date().toISOString() };
  sessionStorage.setItem(STAFF_AUTH_KEY, JSON.stringify(session));
  if (socket) connectSocket();
  return session;
}

export function logoutStaff() {
  sessionStorage.removeItem(STAFF_AUTH_KEY);
  if (socket) connectSocket();
}

// ---------- Menu ----------

const localBySlug = new Map(initialMenu.map((m) => [m.id, m]));
const toCategory = (m) => {
  if (m.category === 'Wedang/Minuman') return 'wedang';
  if (m.category === 'Minuman') return /jamu|kunyit|kunir|kencur|temulawak|sinom|beras/i.test(m.name) ? 'jamu' : 'teh';
  return m.category.toLowerCase();
};
const BACKEND_CATEGORY = {
  wedang: 'Wedang/Minuman',
  kopi: 'Kopi',
  jamu: 'Minuman',
  teh: 'Minuman',
  makanan: 'Makanan',
  snack: 'Snack',
  tambahan: 'Tambahan',
};

function toMenu(m) {
  const local = localBySlug.get(m.slug);
  const category = toCategory(m);
  const variants = m.variants ?? [];
  return {
    id: m.id,
    slug: m.slug,
    name: m.name,
    price: m.price,
    category,
    image: m.image_url || local?.image || categoryDefaultImage[category],
    description: m.description || local?.description || '',
    option: variants.length
      ? {
          label: variants.includes('Es') ? 'Penyajian' : 'Pilihan',
          choices: variants.map((v) => ({ id: v.toLowerCase(), name: v })),
        }
      : null,
    tags: local?.tags ?? [],
    available: m.is_available,
    sold: m.sold_count ?? 0,
  };
}

export async function getMenu() {
  return list(await req('/menus'), 'menus').map(toMenu);
}

export async function saveMenuItem(item) {
  const name = item.name?.trim();
  const price = Number(item.price);
  if (!name) throw new Error('Nama menu wajib diisi.');
  if (!Number.isInteger(price) || price <= 0) throw new Error('Harga harus berupa angka bulat lebih dari 0.');
  const body = {
    name,
    price,
    category: BACKEND_CATEGORY[item.category] ?? 'Makanan',
    description: item.description?.trim() ?? '',
    is_available: item.available ?? true,
    variants: item.option?.choices.map((c) => c.name) ?? [],
    ...(/^https?:\/\//.test(item.image ?? '') && { image_url: item.image }),
  };
  const saved = item.id
    ? await req(`/menus/${item.id}`, { method: 'PATCH', body })
    : await req('/menus', { method: 'POST', body });
  emit('menu');
  return toMenu(saved);
}

export async function deleteMenuItem(id) {
  await req(`/menus/${id}`, { method: 'DELETE' });
  emit('menu');
}

export async function getBestSellers(limit = 6) {
  const menu = await getMenu();
  return menu
    .filter((m) => m.available)
    .sort((a, b) => b.sold - a.sold)
    .slice(0, limit);
}

// ---------- Meja ----------

const toTable = (t) => ({ id: t.id, code: t.code, name: t.name });

async function fetchTables() {
  return list(await req('/tables'), 'tables');
}

export async function getTables() {
  // shortcut: daftar meja di server khusus kasir/admin; pelanggan tanpa login melihat meja bawaan, kodenya dicek ulang lewat getTable saat memesan
  if (!getStaffSession()?.token) return initialTables;
  return (await fetchTables()).filter((t) => t.is_active).map(toTable);
}

export async function getTable(code) {
  try {
    const table = toTable(await req(`/tables/${encodeURIComponent(String(code).toUpperCase())}`));
    join('join:table', { table_code: table.code });
    return table;
  } catch (err) {
    if (err.status === 404 || err.status === 400) return null;
    throw err;
  }
}

export async function addTable(name) {
  const all = await fetchTables();
  const lastNumber = Math.max(0, ...all.map((t) => Number(t.code.slice(1)) || 0));
  const code = `M${String(lastNumber + 1).padStart(2, '0')}`;
  const table = await req('/tables', { method: 'POST', body: { code, name: name?.trim() || `Meja ${lastNumber + 1}` } });
  emit('tables');
  return toTable(table);
}

async function patchTable(code, body) {
  const table = (await fetchTables()).find((t) => t.code === code);
  if (!table) throw new Error('Meja tidak ditemukan.');
  await req(`/tables/${table.id}`, { method: 'PATCH', body });
  emit('tables');
}

export async function renameTable(code, name) {
  const clean = name?.trim();
  if (!clean) throw new Error('Nama meja tidak boleh kosong.');
  await patchTable(code, { name: clean });
}

// Server tidak menghapus meja (riwayat pesanan tetap utuh); meja dinonaktifkan
export const deleteTable = (code) => patchTable(code, { is_active: false });

// ---------- Pesanan ----------

const PAYMENT_STATUS = { lunas: 'lunas', menunggu_verifikasi: 'menunggu_verifikasi' };

function toOrder(o) {
  return cancelIfUnpaid({
    id: o.id,
    code: o.order_code,
    orderType: o.order_type,
    tableCode: o.table?.code ?? 'BUNGKUS',
    tableName: o.table?.name ?? 'Bungkus (Takeaway)',
    customerName: o.customer_name ?? '',
    note: o.note ?? '',
    items: (o.items ?? []).map((it) => ({
      menuId: it.menu_id,
      choiceId: it.variant_name?.toLowerCase() ?? null,
      name: it.menu_name,
      choice: it.variant_name ?? null,
      price: it.unit_price,
      qty: it.quantity,
      note: it.note ?? '',
    })),
    total: o.total_amount,
    // menunggu_pembayaran tampil sebagai "diterima + belum bayar", sama seperti alur di halaman
    status: o.order_status === 'menunggu_pembayaran' ? 'diterima' : o.order_status,
    paymentMethod: o.payment_method === 'midtrans' || o.payment_method === 'qris' ? 'qris' : 'kasir',
    paymentStatus: PAYMENT_STATUS[o.payment_status] ?? 'belum_bayar',
    paymentUrl: o.payment?.redirect_url ?? null,
    cashReceived: o.cash_received ?? null,
    cashChange: o.cash_change ?? null,
    cashierName: o.cashier?.name ?? null,
    packagingType: o.packaging_type ?? null,
    createdAt: o.created_at,
    paidAt: o.paid_at ?? null,
    statusHistory: (o.status_history ?? [])
      .filter((h) => h.status !== 'menunggu_pembayaran')
      .map((h) => ({ status: h.status, at: h.at })),
  });
}

// Simpan pembatalan otomatis ke server. Pesanan yang keburu dibayar ditolak server (409), jadi aman.
// shortcut: hanya jalan saat layar kasir/pemilik terbuka, pindahkan ke backend bila harus batal tanpa layar staf
const cancelling = new Set();
async function cancelOverdue(rows) {
  if (!['kasir', 'admin'].includes(getStaffSession()?.role)) return;
  const overdue = rows.filter(
    (o) => o.order_status === 'menunggu_pembayaran' && toOrder(o).status === 'dibatalkan' && !cancelling.has(o.id),
  );
  overdue.forEach((o) => cancelling.add(o.id));
  for (const o of overdue) {
    await req(`/orders/${o.id}/status`, { method: 'PATCH', body: { order_status: 'dibatalkan' } }).catch(() => {});
    cancelling.delete(o.id);
  }
}

export async function createOrder({
  tableCode,
  orderType = 'meja',
  customerName,
  note,
  items,
  paymentMethod = 'kasir',
  paymentStatus = 'belum_bayar',
  cashReceived = null,
  packagingType = null,
}) {
  const isTakeaway = orderType === 'bungkus' || String(tableCode).toUpperCase() === 'BUNGKUS';
  let tableId;
  if (!isTakeaway) {
    const table = await getTable(tableCode);
    if (!table) throw new Error('Meja tidak dikenali. Silakan scan ulang QR code di meja.');
    tableId = table.id;
  }

  const menu = await getMenu();
  const lines = items
    .filter((it) => it.qty > 0)
    .map((it) => {
      const m = menu.find((x) => x.id === it.menuId);
      if (!m) throw new Error('Ada menu yang sudah tidak tersedia. Muat ulang halaman menu.');
      if (!m.available) throw new Error(`${m.name} sedang habis. Hapus dari keranjang dulu, ya.`);
      const choice = m.option?.choices.find((c) => c.id === it.choiceId) ?? m.option?.choices[0];
      return { menu_id: m.id, variant_name: choice?.name ?? null, quantity: it.qty, note: it.note?.trim() || '' };
    });
  if (lines.length === 0) throw new Error('Keranjang masih kosong.');

  // Pesanan dari kasir (POS) langsung dilunasi di server; QRIS pelanggan lewat Midtrans
  const online = paymentMethod === 'qris' && paymentStatus !== 'lunas';
  let order = await req('/orders', {
    method: 'POST',
    body: {
      order_type: isTakeaway ? 'bungkus' : 'meja',
      ...(tableId && { table_id: tableId }),
      customer_name: customerName?.trim() || (isTakeaway ? 'Pelanggan Bungkus' : ''),
      note: note?.trim() || '',
      ...(isTakeaway && { packaging_type: packagingType || 'Kemasan Standar + Kantong Ramah Lingkungan' }),
      payment_method: online ? 'midtrans' : 'kasir',
      items: lines,
    },
  });

  if (paymentStatus === 'lunas') {
    await req(`/payments/cashier/${order.order_code}/confirm`, {
      method: 'POST',
      body: { cash_received: Math.max(cashReceived ?? 0, order.total_amount) },
    });
    order = await req(`/orders/${order.id}`);
  }

  let paymentUrl = null;
  if (online) {
    // Gagal membuat link Midtrans tidak membatalkan pesanan; pelanggan masih bisa pindah bayar di kasir
    paymentUrl = await req('/payments/midtrans', { method: 'POST', body: { order_code: order.order_code } })
      .then((p) => p.redirect_url)
      .catch(() => null);
  }

  emit('orders');
  return { ...toOrder(order), paymentUrl: paymentUrl ?? order.payment?.redirect_url ?? null };
}

export async function getOrders() {
  if (getStaffSession()?.token) {
    const rows = list(await req('/orders?date=all'), 'orders');
    cancelOverdue(rows);
    return rows.map(toOrder);
  }
  // Pelanggan: pesanan aktif di meja yang sedang dipakai
  let code = null;
  try {
    code = JSON.parse(sessionStorage.getItem(CUSTOMER_SESSION_KEY))?.table?.code;
  } catch {
    /* sesi rusak: anggap belum pilih meja */
  }
  if (!code) return [];
  join('join:table', { table_code: code });
  return list(await req(`/tables/${code}/orders?include_completed=true`), 'orders').map(toOrder);
}

// Transaksi admin: pesanan live + histori (sintetis) dalam rentang WIB; backend membatasi 200 per halaman
export async function getTransactions(from, to) {
  const path = (page) => `/orders?data_source=all&start_date=${from}&end_date=${to}&limit=200&page=${page}`;
  const first = await req(path(1));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, (first.pagination?.total_pages ?? 1) - 1) }, (_, i) => req(path(i + 2))),
  );
  return [first, ...rest].flatMap((d) => list(d, 'orders')).map(toOrder);
}

export async function getOrder(id) {
  try {
    const order = toOrder(await req(`/orders/${encodeURIComponent(id)}`));
    join('join:order', { order_code: order.code });
    return order;
  } catch (err) {
    if (err.status === 404 || err.status === 400) return null;
    throw err;
  }
}

export async function updateOrderStatus(id, status) {
  const order = await req(`/orders/${id}/status`, { method: 'PATCH', body: { order_status: status } });
  emit('orders');
  return toOrder(order);
}

export async function updateOrderTable() {
  throw new Error('Pindah meja belum didukung server. Batalkan pesanan lalu buat ulang di meja yang benar.');
}

export async function setPaymentStatus(id, paymentStatus, extra = {}) {
  const order = await req(`/orders/${encodeURIComponent(id)}`);
  const code = order.order_code;

  if (paymentStatus === 'lunas' && getStaffSession()?.token) {
    await req(`/payments/cashier/${code}/confirm`, {
      method: 'POST',
      body: { cash_received: Math.max(extra.cashReceived ?? 0, order.total_amount) },
    });
  } else if (paymentStatus === 'lunas') {
    // Pelanggan menekan "sudah bayar": cek langsung ke Midtrans
    const status = await req(`/payments/midtrans/${code}/status`);
    if (status.payment_status !== 'lunas') {
      throw new Error('Pembayaran belum masuk. Selesaikan dulu di halaman Midtrans, lalu cek lagi.');
    }
  } else if (extra.paymentMethod === 'kasir') {
    await req(`/orders/${code}/payment-method`, { method: 'PATCH', body: { payment_method: 'kasir' } });
  } else {
    throw new Error('Pesanan yang sudah lunas tidak bisa dibatalkan pembayarannya.');
  }

  emit('orders');
  return getOrder(id);
}

// Satu pembayaran untuk semua pesanan belum lunas di meja (rombongan bayar sekali di kasir)
export async function payTable(tableCode) {
  await req(`/payments/cashier/table/${encodeURIComponent(tableCode)}/confirm`, { method: 'POST', body: {} });
  emit('orders');
}

// ---------- Ringkasan penjualan (Analytics backend) ----------

export async function getSalesSummary(days = 14, until = new Date()) {
  const today = dayKey(until);
  const start = shiftDay(today, 1 - days);
  const shift = days === 1 ? 7 : days;
  const range = (from, to) => `start_date=${from}&end_date=${to}`;
  const [cur, prev, top, busy] = await Promise.all([
    req(`/analytics/summary?${range(start, today)}&granularity=day`),
    req(`/analytics/summary?${range(shiftDay(start, -shift), shiftDay(today, -shift))}`),
    req(`/analytics/top-menus?${range(start, today)}&limit=10`),
    req(`/analytics/busy-hours?${range(start, today)}`),
  ]);
  const totals = (s) => ({
    revenue: s.summary.total_revenue,
    orders: s.summary.completed_orders,
    averageOrder: s.summary.average_order_value,
  });
  const topItems = top.items.map((i) => ({ menuId: i.menu_id, name: i.menu_name, qty: i.qty_sold, revenue: i.revenue }));

  const scale = 7 / days;
  return {
    ...totals(cur),
    previous: totals(prev),
    // shortcut: backend belum menghitung pesanan rombongan (>= 6 porsi); tampil 0 sampai ada endpoint-nya
    groupOrders: 0,
    daily: Array.from({ length: days }, (_, i) => {
      const day = shiftDay(today, 1 - days + i);
      return { date: `${day}T12:00:00+07:00`, revenue: cur.trend.find((t) => t.bucket === day)?.revenue ?? 0 };
    }),
    hourly: Array.from({ length: 13 }, (_, i) => ({
      hour: i + 9,
      orders: busy.hourly.find((h) => h.hour === i + 9)?.orders ?? 0,
    })),
    topItems,
    forecast: topItems.slice(0, 5).map((item, idx) => ({
      menuId: item.menuId,
      name: item.name,
      projectedPortions: Math.max(12, Math.round(item.qty * scale * (1.08 - idx * 0.02))),
    })),
  };
}

// ---------- Asisten menu (AI backend, ada fallback di server) ----------

export async function askAssistant({ prompt = '', people = 4, budget = 0, preferences = [], exclude = [] }) {
  const data = await req('/ai/assistant', {
    method: 'POST',
    // server mewajibkan prompt minimal 3 huruf; tombol cepat di asisten bisa mengirim prompt kosong
    body: { prompt: prompt.trim().length >= 3 ? prompt : `Rekomendasi menu untuk ${people} orang`, people, ...(budget > 0 && { budget }), preferences, excluded: exclude },
  });
  return {
    reply: data.reply,
    items: (data.recommended_items ?? []).map((it) => ({
      menuId: it.menu_id,
      choiceId: it.choice_id ?? null,
      choice: it.choice_name ?? null,
      name: it.menu_name,
      price: it.unit_price,
      qty: it.quantity,
    })),
    total: data.estimated_total ?? 0,
    offTopic: Boolean(data.is_off_topic),
  };
}

// Data ada di server; tombol reset demo hanya memuat ulang tampilan
export function resetDemoData() {
  ['menu', 'tables', 'orders'].forEach(emit);
}

// ---------- Group order (link undangan + draft per anggota) ----------

const GROUP_KEY = 'bungadi.groupOrder';

// Keanggotaan grup di HP ini: { groupCode, tableCode, memberId, memberToken, name, isHost }
export function getGroupMembership() {
  try {
    return JSON.parse(localStorage.getItem(GROUP_KEY));
  } catch {
    return null;
  }
}

export function clearGroupMembership() {
  localStorage.removeItem(GROUP_KEY);
  emit('group');
}

function saveMembership({ group_order: g, member, member_token: memberToken }) {
  localStorage.setItem(
    GROUP_KEY,
    JSON.stringify({
      groupCode: g.group_code,
      tableCode: g.table.code,
      memberId: member.id,
      memberToken,
      name: member.name,
      isHost: member.is_host,
    }),
  );
  join('join:group', { group_code: g.group_code });
  emit('group', g);
  return g;
}

const memberHeaders = () => {
  const token = getGroupMembership()?.memberToken;
  return token ? { 'X-Group-Member-Token': token } : {};
};

const groupPath = (path = '') => `/group-orders/${encodeURIComponent(getGroupMembership()?.groupCode ?? '')}${path}`;

async function groupReq(path, options = {}) {
  const group = await req(groupPath(path), { ...options, headers: memberHeaders() });
  emit('group', group);
  return group;
}

export async function createGroupOrder({ tableCode, hostName }) {
  return saveMembership(
    await req('/group-orders', { method: 'POST', body: { table_code: tableCode, host_name: hostName.trim() } }),
  );
}

export async function joinGroupOrder(groupCode, name) {
  const mine = getGroupMembership();
  return saveMembership(
    await req(`/group-orders/${encodeURIComponent(groupCode)}/join`, {
      method: 'POST',
      body: { name: name.trim() },
      // token lama membuat join idempoten bila HP ini sudah anggota grup yang sama
      headers: mine?.groupCode === groupCode ? { 'X-Group-Member-Token': mine.memberToken } : {},
    }),
  );
}

// Snapshot grup + current_member (null bila token tidak lagi terdaftar, mis. sudah dikeluarkan)
export async function getGroupOrder(groupCode) {
  const mine = getGroupMembership();
  join('join:group', { group_code: groupCode });
  return req(`/group-orders/${encodeURIComponent(groupCode)}`, {
    headers: mine?.groupCode === groupCode ? { 'X-Group-Member-Token': mine.memberToken } : {},
  });
}

// Ganti seluruh pilihan anggota sekaligus; selama masih memilih is_ready tetap false
export const saveMyGroupItems = (items) =>
  groupReq('/my-items', {
    method: 'PUT',
    body: {
      items: items.map((it) => ({
        menu_id: it.menuId,
        variant_name: it.choice ?? null,
        quantity: it.qty,
        note: it.note?.trim() || '',
      })),
      is_ready: false,
    },
  });

export const setGroupReady = (isReady) => groupReq('/ready', { method: 'PATCH', body: { is_ready: isReady } });

export const removeGroupMember = (memberId) => groupReq(`/members/${memberId}`, { method: 'DELETE' });

export async function cancelGroupOrder() {
  await groupReq('/cancel', { method: 'POST', body: {} });
  clearGroupMembership();
}

// Host: semua pilihan anggota jadi 1 pesanan resmi, lalu bayar seperti pesanan biasa
export async function checkoutGroupOrder({ paymentMethod, customerName }) {
  const online = paymentMethod === 'qris';
  const data = await req(groupPath('/checkout'), {
    method: 'POST',
    body: { payment_method: online ? 'midtrans' : 'kasir', ...(customerName?.trim() && { customer_name: customerName.trim() }) },
    headers: memberHeaders(),
  });
  const order = data.order;
  const paymentUrl = online
    ? await req('/payments/midtrans', { method: 'POST', body: { order_code: order.order_code } })
        .then((p) => p.redirect_url)
        .catch(() => null)
    : null;
  emit('orders');
  return { ...toOrder(order), paymentUrl };
}
