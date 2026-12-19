import { useState } from 'react';
import { cx } from './ui';
import { classifyTrend } from '../utils/chartTrend';

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });

function niceMax(value) {
  if (value <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 2.5, 5, 10].map((m) => m * step).find((m) => m >= value);
}

function trendBarColor(direction, isSingle, isActive) {
  if (isSingle) return isActive ? 'bg-terakota-800' : 'bg-terakota-700';
  if (direction === 'up') return isActive ? 'bg-[#15803d]' : 'bg-[#16a34a]';
  if (direction === 'down') return isActive ? 'bg-[#b91c1c]' : 'bg-[#dc2626]';
  return isActive ? 'bg-[#a89b8c]' : 'bg-[#d6ccc2]';
}

function deltaText(t, index, totalLen, format) {
  if (index === 0) return totalLen === 1 ? 'Periode hari ini' : 'Titik awal periode';
  if (t.direction === 'up') return `▲ +${format(t.delta)}${t.pct !== null ? ` (+${t.pct}%)` : ''}`;
  if (t.direction === 'down') return `▼ -${format(Math.abs(t.delta))}${t.pct !== null ? ` (${t.pct}%)` : ''}`;
  return '• Sama dengan sebelumnya';
}

// mode 'trend': hijau saat naik, merah saat turun dibanding titik sebelumnya. mode 'load': netral, puncak ditonjolkan.
export function ColumnChart({ data, format, labelEvery = 1, caption, mode = 'default' }) {
  const [active, setActive] = useState(null);
  const peak = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const peakVal = data[peak]?.value ?? 0;
  const max = niceMax(peakVal);
  const nonZero = data.filter((d) => d.value > 0);
  const avg = nonZero.length ? nonZero.reduce((s, d) => s + d.value, 0) / nonZero.length : 0;
  const ticks = [max, max / 2, 0];
  const trends = classifyTrend(data.map((d) => d.value));
  const isSingle = data.length === 1;
  // Antar jam bukan naik/turun: cukup tonjolkan jam puncak
  const isLoad = mode === 'load';

  return (
    <figure>
      {data.length > 1 && !isLoad && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs font-medium text-kopi-600">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#16a34a]" aria-hidden="true" />
              Naik
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#dc2626]" aria-hidden="true" />
              Turun
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#d6ccc2]" aria-hidden="true" />
              Awal / tetap
            </span>
          </div>
          <span className="tabular-nums text-kopi-700">
            Rata-rata {format(Math.round(avg))}
          </span>
        </div>
      )}

      <div className="pt-6">
        <div className="flex gap-2">
          <div className="relative h-44 w-10 shrink-0 text-right text-xs tabular-nums text-kopi-600">
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(t / max) * 100}%` }}>
                {compact.format(t)}
              </span>
            ))}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative h-44">
              {ticks.map((t) => (
                <div
                  key={t}
                  className="absolute inset-x-0 border-t border-dashed border-kopi-200/75"
                  style={{ bottom: `${(t / max) * 100}%` }}
                />
              ))}
              <div className="absolute inset-0 flex items-end gap-[3px]" onPointerLeave={() => setActive(null)}>
                {data.map((d, i) => {
                  const t = trends[i];
                  return (
                    <button
                      key={d.label}
                      type="button"
                      aria-label={`${d.label}: ${format(d.value)}`}
                      onPointerEnter={() => setActive(i)}
                      onClick={() => setActive(active === i ? null : i)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      className="group relative flex h-full flex-1 items-end justify-center rounded-t-[6px] transition-colors hover:bg-kopi-50/70"
                    >
                      <span
                        className={cx(
                          'block w-full max-w-7 rounded-t-[5px] transition-all duration-150',
                          isLoad ? (i === peak ? 'bg-terakota-700' : 'bg-kopi-300') : trendBarColor(t.direction, isSingle, active === i),
                          active !== null && active !== i && 'opacity-45',
                        )}
                        style={{ height: `${Math.max((d.value / max) * 100, d.value ? 2 : 0)}%` }}
                      />
                      {i === peak && active === null && d.value > 0 && (
                        <span
                          className={cx(
                            'pointer-events-none absolute text-xs font-semibold whitespace-nowrap text-kopi-900',
                            isSingle
                              ? 'left-1/2 -translate-x-1/2'
                              : i <= 1
                                ? 'left-0'
                                : i >= data.length - 2
                                  ? 'right-0'
                                  : 'left-1/2 -translate-x-1/2',
                          )}
                          style={{ bottom: `calc(${(d.value / max) * 100}% + 4px)` }}
                        >
                          {format(d.value)}
                        </span>
                      )}
                      {active === i && (
                        <span
                          className={cx(
                            'pointer-events-none absolute z-20 rounded-[10px] border border-kopi-200 bg-white px-3 py-2 text-left whitespace-nowrap shadow-lift',
                            isSingle
                              ? 'left-1/2 -translate-x-1/2'
                              : i <= 1
                                ? 'left-0'
                                : i >= data.length - 2
                                  ? 'right-0'
                                  : 'left-1/2 -translate-x-1/2',
                          )}
                          style={{ bottom: `calc(${(d.value / max) * 100}% + 8px)` }}
                        >
                          <span className="block text-sm font-bold tabular-nums text-kopi-950">{format(d.value)}</span>
                          <span className="block text-xs text-kopi-600">{d.label}</span>
                          {!isLoad && <span
                            className={cx(
                              'mt-0.5 block text-[11px] font-semibold tabular-nums',
                              t.direction === 'up'
                                ? 'text-[#15803d]'
                                : t.direction === 'down'
                                  ? 'text-[#b91c1c]'
                                  : 'text-kopi-600',
                            )}
                          >
                            {deltaText(t, i, data.length, format)}
                          </span>}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-2 flex gap-[3px] text-xs text-kopi-600">
              {data.map((d, i) => (
                <span key={d.label} className="flex-1 text-center whitespace-nowrap">
                  {i % labelEvery === 0 ? d.short : ''}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <details className="mt-3 text-sm">
        <summary className="inline-flex min-h-[36px] cursor-pointer items-center text-xs font-medium text-kopi-600 hover:text-kopi-900">
          Lihat sebagai tabel
        </summary>
        <table className="mt-2 w-full text-left text-xs">
          {caption && <caption className="sr-only">{caption}</caption>}
          <tbody className="divide-y divide-kopi-100">
            {data.map((d) => (
              <tr key={d.label}>
                <td className="py-1.5 text-kopi-600">{d.label}</td>
                <td className="py-1.5 text-right font-medium tabular-nums text-kopi-900">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

// Daftar peringkat dengan batang horizontal palet cokelat-terakota agar hijau/merah fokus untuk naik/turun
export function RankedBars({ data, format }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ol className="space-y-3">
      {data.map((d, i) => (
        <li key={d.label}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate text-kopi-900">
              <span className="mr-1.5 font-semibold tabular-nums text-kopi-600">{i + 1}.</span>
              {d.label}
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-kopi-900">{format(d.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-kopi-100">
            <div
              className={cx(
                'h-full rounded-full',
                i === 0 ? 'bg-terakota-700' : i < 3 ? 'bg-terakota-500' : 'bg-kopi-300',
              )}
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
