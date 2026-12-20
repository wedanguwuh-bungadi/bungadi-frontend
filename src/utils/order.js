// Alur status pesanan: diterima → diproses → siap diambil → selesai
export const STATUS_FLOW = ['diterima', 'diproses', 'siap_diantar', 'selesai'];

export const ORDER_STATUS = {
  diterima: {
    label: 'Baru',
    customerText: 'Pesananmu sudah masuk dan diterima kasir.',
    badge: 'bg-[#fdf4e7] text-[#9a4b0b] ring-1 ring-[#f2d6b0]',
    dot: 'bg-[#b45309]',
    action: 'Proses pesanan',
  },
  diproses: {
    label: 'Diproses',
    customerText: 'Sedang disiapkan di dapur. Perkiraan siap sekitar 10 menit lagi.',
    badge: 'bg-[#eef4fb] text-[#1d4ed8] ring-1 ring-[#c9dcf7]',
    dot: 'bg-[#1d4ed8]',
    action: 'Siap diambil',
  },
  siap_diantar: {
    label: 'Siap diambil',
    customerText: 'Pesanan sudah siap. Silakan ambil di meja kasir.',
    badge: 'bg-[#edf7f0] text-[#166534] ring-1 ring-[#c2e4cc]',
    dot: 'bg-[#15803d]',
    action: 'Tandai selesai',
  },
  selesai: {
    label: 'Selesai',
    customerText: 'Pesanan sudah diambil. Selamat menikmati!',
    badge: 'bg-kopi-100 text-kopi-700 ring-1 ring-kopi-200',
    dot: 'bg-kopi-500',
    action: 'Selesai',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    customerText: 'Pesanan ini batal. Pesanan yang belum dibayar dalam 1 jam batal otomatis. Silakan pesan lagi, atau hubungi kasir bila ada pertanyaan.',
    badge: 'bg-[#fdf1f0] text-[#b42318] ring-1 ring-[#f5c7c2]',
    dot: 'bg-[#b42318]',
    action: 'Batalkan',
  },
};

export const PAYMENT_STATUS = {
  belum_bayar: { label: 'Belum bayar', badge: 'bg-[#fdf1f0] text-[#b42318] ring-1 ring-[#f5c7c2]', dot: 'bg-[#b42318]' },
  menunggu_verifikasi: { label: 'Menunggu konfirmasi', badge: 'bg-[#fdf4e7] text-[#9a4b0b] ring-1 ring-[#f2d6b0]', dot: 'bg-[#b45309]' },
  lunas: { label: 'Lunas', badge: 'bg-[#edf7f0] text-[#166534] ring-1 ring-[#c2e4cc]', dot: 'bg-[#15803d]' },
};

// 2 opsi pembayaran bersih: Bayar di Kasir (default warung) & QRIS Kedai (konfirmasi kasir)
export const PAYMENT_METHODS = {
  kasir: {
    id: 'kasir',
    shortLabel: 'Bayar di Kasir',
    label: 'Bayar di Kasir',
    subLabel: 'Pesan sekarang, bayar tunai atau QRIS di kasir supaya pesanan mulai dibuat.',
    badgeText: 'KASIR',
    pillBadge: 'bg-kopi-100 text-kopi-800 ring-kopi-200',
  },
  qris: {
    id: 'qris',
    shortLabel: 'QRIS Kedai',
    label: 'QRIS Kedai (Scan dari Meja)',
    subLabel: 'Scan QRIS dari aplikasi bank atau e-wallet, pesanan mulai dibuat setelah lunas.',
    badgeText: 'QRIS',
    pillBadge: 'bg-terakota-50 text-terakota-800 ring-terakota-200',
  },
};

export function paymentMethodLabel(order) {
  if (!order?.paymentMethod) return PAYMENT_METHODS.kasir.shortLabel;
  return PAYMENT_METHODS[order.paymentMethod]?.shortLabel ?? PAYMENT_METHODS.kasir.shortLabel;
}

export const ACTIVE_STATUSES = ['diterima', 'diproses', 'siap_diantar'];

export function nextStatus(status) {
  const index = STATUS_FLOW.indexOf(status);
  if (index === -1 || index === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[index + 1];
}

export function prevStatus(status) {
  const index = STATUS_FLOW.indexOf(status);
  if (index <= 0) return null;
  return STATUS_FLOW[index - 1];
}

export const countItems = (items) => items.reduce((sum, it) => sum + it.qty, 0);

// Kunci keranjang: "menuId", atau "menuId:pilihan" untuk menu dengan pilihan (panas/es, dadar/ceplok)
export const cartKey = (menuId, choiceId) => (choiceId ? `${menuId}:${choiceId}` : menuId);

// Normalisasi catatan keranjang: mendukung array per porsi maupun string lama di sessionStorage
export const normalizeNotes = (val) => (Array.isArray(val) ? val : val ? [String(val)] : []);

// Catatan per porsi → baris pesanan: porsi dengan catatan sama digabung (tanpa catatan lebih dulu)
// mis. qty 3, ['tanpa es', '', ''] → [{ qty 2, note '' }, { qty 1, note 'tanpa es' }]
export function groupPortionNotes(qty, notes = []) {
  const list = normalizeNotes(notes);
  const counts = new Map();
  for (let i = 0; i < qty; i += 1) {
    const note = (list[i] ?? '').trim();
    counts.set(note, (counts.get(note) ?? 0) + 1);
  }
  return [...counts]
    .map(([note, n]) => ({ qty: n, note }))
    .sort((a, b) => (b.note === '') - (a.note === ''));
}

// Isi keranjang → baris pesanan lengkap dengan pilihan, harga, dan catatan per porsi
export function cartLines(menu, cart, itemNotes = {}) {
  return Object.entries(cart).flatMap(([key, qty]) => {
    const [menuId, choiceId] = key.split(':');
    const item = menu.find((m) => m.id === menuId);
    if (!item) return [];
    const choice = item.option?.choices.find((c) => c.id === choiceId);
    const raw = normalizeNotes(itemNotes[key]);
    const notes = Array.from({ length: qty }, (_, i) => raw[i] ?? '');
    const grouped = groupPortionNotes(qty, notes);
    const noteSummary = grouped
      .filter((g) => g.note)
      .map((g) => (qty > 1 ? `${g.qty}× ${g.note}` : g.note))
      .join('; ');
    return [
      {
        key,
        item,
        menuId,
        choiceId: choice?.id ?? null,
        name: item.name,
        choice: choice?.name ?? null,
        price: choice?.price ?? item.price,
        qty,
        notes,
        note: noteSummary,
      },
    ];
  });
}

// Pecah baris keranjang berdasarkan catatan per porsi agar dapur melihat catatan tiap porsi secara akurat
export function expandOrderItems(lines) {
  return lines.flatMap((l) =>
    groupPortionNotes(l.qty, l.notes ?? (l.note ? [l.note] : [])).map((g) => ({
      menuId: l.menuId,
      choiceId: l.choiceId,
      choice: l.choice,
      qty: g.qty,
      note: g.note,
    })),
  );
}

export const lineName = (line) => (line.choice ? `${line.name} (${line.choice})` : line.name);
export const lineKey = (line) => `${line.menuId}:${line.choiceId ?? ''}`;

export function priceRange(item) {
  const prices = item.option?.choices.map((c) => c.price ?? item.price) ?? [item.price];
  return [Math.min(...prices), Math.max(...prices)];
}

// Timer: hijau < 30 menit, oranye 30–45 menit, merah ≥ 45 menit
export const ORDER_WARN_MINUTES = 30;
export const ORDER_LATE_MINUTES = 45;

// Pesanan baru boleh diproses/digeser setelah lunas
export const isPaid = (order) => order.paymentStatus === 'lunas';

// Pesanan yang belum dibayar dalam 1 jam batal sendiri
export const payDeadline = (order) => new Date(order.createdAt).getTime() + 60 * 60 * 1000;

// Yang pernah lunas (paidAt terisi) tidak ikut batal: itu koreksi kasir, bukan pesanan yang ditinggal
export function cancelIfUnpaid(order, now = Date.now()) {
  const deadline = payDeadline(order);
  if (order.status !== 'diterima' || order.paymentStatus !== 'belum_bayar' || order.paidAt || now < deadline) return order;
  return {
    ...order,
    status: 'dibatalkan',
    statusHistory: [...(order.statusHistory ?? []), { status: 'dibatalkan', at: new Date(deadline).toISOString() }],
  };
}

// Waktu lunas. Koreksi bayar saat pesanan sudah diracik tidak mengulang timer dapur.
export const nextPaidAt = (order, paymentStatus, nowIso) => {
  if (paymentStatus !== 'lunas') return order.paidAt ?? null;
  return order.paidAt && (isPaid(order) || order.status !== 'diterima') ? order.paidAt : nowIso;
};

// Dapur menerima pesanan saat lunas; pesanan lama tanpa paidAt memakai waktu pesan
export const kitchenSince = (order) => order.paidAt ?? order.createdAt;

export function elapsedLabel(createdAt, now) {
  const sec = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 1000));
  const late = sec >= ORDER_LATE_MINUTES * 60;
  const warn = !late && sec >= ORDER_WARN_MINUTES * 60;
  const min = Math.floor(sec / 60);
  const text = min < 60 ? `${min}:${String(sec % 60).padStart(2, '0')}` : `${Math.floor(min / 60)} jam ${min % 60} mnt`;
  return { text, late, warn };
}
