// Klasifikasi arah tiap titik dibanding titik sebelumnya: 'up' (naik), 'down' (turun), 'flat' (awal / tetap)
export function classifyTrend(values) {
  return values.map((value, i) => {
    if (i === 0) return { direction: 'flat', delta: 0, pct: null };
    const prev = values[i - 1];
    const delta = value - prev;
    const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
    const pct = prev > 0 ? Math.round((delta / prev) * 100) : null;
    return { direction, delta, pct };
  });
}
