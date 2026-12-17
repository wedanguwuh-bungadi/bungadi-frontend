// Koordinat kedai di Patuk, Gunungkidul
const LAT = -7.8377;
const LON = 110.5106;
const rad = (d) => (d * Math.PI) / 180;

// Jam matahari terbenam (WIB, 'HH.MM') memakai rumus NOAA; meleset ±1–2 menit, cukup untuk saran jam datang
export function sunsetWib(date = new Date()) {
  const wib = new Date(date.getTime() + 7 * 3600000);
  const start = Date.UTC(wib.getUTCFullYear(), 0, 1);
  const day = Math.floor((Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) - start) / 86400000);
  const g = ((2 * Math.PI) / 365) * day;
  const eqTime =
    229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(rad(90.833)) / (Math.cos(rad(LAT)) * Math.cos(decl)) - Math.tan(rad(LAT)) * Math.tan(decl));
  const minutes = Math.round(720 - 4 * (LON - (ha * 180) / Math.PI) - eqTime + 420);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}.${String(minutes % 60).padStart(2, '0')}`;
}
