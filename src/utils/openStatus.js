const WIB_OFFSET_MS = 7 * 3600000;
const pad = (h) => `${String(h).padStart(2, '0')}.00`;

// Kedai buka tiap hari; jam dihitung dalam WIB supaya pengunjung dari zona lain tetap melihat status yang benar
export function openStatus(date = new Date(), open = 10, close = 20) {
  const hour = new Date(date.getTime() + WIB_OFFSET_MS).getUTCHours();
  const isOpen = hour >= open && hour < close;
  return { open: isOpen, label: isOpen ? `Buka sekarang, tutup ${pad(close)}` : `Tutup, buka lagi ${pad(open)}` };
}
