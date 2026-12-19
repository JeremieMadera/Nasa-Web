import { useLayoutEffect, useRef, useState } from "react";
import type { Tonight } from "@nasa-explorer/shared";
import { formatHour, formatTime } from "../../lib/sky";

const H = 230;
const LEFT = 44;
const RIGHT = 12;
const TOP = 34;
const BOTTOM = 40;
const PLOT_H = H - TOP - BOTTOM;
const DARK = -12;

interface Row {
  at: string;
  cloud: number | null;
  sun: number;
}

/** The evening-to-morning slice of the 24 hours: an hour before sunset to an hour after sunrise. */
export function nightRows(t: Tonight): Row[] {
  const rows = t.sky.hours.map((h, i) => ({ at: h.at, cloud: t.clouds[i]?.cloudCover ?? null, sun: h.sunAltitude }));
  const first = rows.findIndex((r) => r.sun < 0);
  let last = rows.length - 1;
  while (last > 0 && rows[last].sun >= 0) last--;
  if (first === -1) return rows;
  return rows.slice(Math.max(0, first - 1), Math.min(rows.length, last + 2));
}

/** Cloud cover per hour of the night, with the fully dark hours shaded and the best window marked. */
export function CloudChart({ tonight }: { tonight: Tonight }) {
  const tz = tonight.location.timeZone;
  const rows = nightRows(tonight);
  const [hover, setHover] = useState<number | null>(null);
  const window = tonight.nights[0]?.window ?? null;
  // Draw at the real pixel width, so the text keeps its size on a phone instead of shrinking with the SVG.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (rows.every((r) => r.cloud === null)) {
    return (
      <p className="m-0 rounded-[18px] border-2 border-ink bg-white p-5 font-mono text-sm">
        No hay pronóstico de nubes para esta fecha (solo existe para los próximos 7 días).
      </p>
    );
  }

  const slot = (W - LEFT - RIGHT) / rows.length;
  const barW = Math.min(24, slot - 4);
  const xOf = (i: number) => LEFT + i * slot;
  const y = (pct: number) => TOP + PLOT_H - (pct / 100) * PLOT_H;
  const inWindow = (at: string) => !!window && at >= window.start && at < window.end;
  const winIdx = rows.map((r, i) => (inWindow(r.at) ? i : -1)).filter((i) => i >= 0);

  return (
    <figure className="m-0 flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[13px]">
        <span>Nubosidad por hora (% del cielo cubierto), hora local</span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3.5 w-3.5 rounded-sm border border-ink/30 bg-ink/15" />
          Noche cerrada
        </span>
      </figcaption>
      <div className="relative rounded-[18px] border-2 border-ink bg-white p-3 shadow-[5px_5px_0_var(--color-ink)] sm:p-4">
        <div ref={box}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Gráfico de nubosidad por hora. Los valores están en la tabla que sigue."
          onMouseLeave={() => setHover(null)}
        >
          {/* dark hours: shaded columns behind everything */}
          {rows.map((r, i) =>
            r.sun <= DARK ? <rect key={`d${r.at}`} x={xOf(i)} y={TOP} width={slot} height={PLOT_H} className="fill-ink/10" /> : null,
          )}
          {/* grid */}
          {[0, 50, 100].map((p) => (
            <g key={p}>
              <line x1={LEFT} x2={W - RIGHT} y1={y(p)} y2={y(p)} className="stroke-ink/15" strokeWidth={1} />
              <text x={LEFT - 8} y={y(p) + 4} textAnchor="end" className="fill-ink font-mono text-[12px]">{p}%</text>
            </g>
          ))}
          {/* best window bracket */}
          {winIdx.length > 0 && (
            <g>
              <line x1={xOf(winIdx[0]) + 2} x2={xOf(winIdx[winIdx.length - 1]) + slot - 2} y1={TOP - 12} y2={TOP - 12} className="stroke-ink" strokeWidth={2} strokeLinecap="round" />
              <text x={(xOf(winIdx[0]) + xOf(winIdx[winIdx.length - 1]) + slot) / 2} y={TOP - 18} textAnchor="middle" className="fill-ink font-display text-[13px] font-extrabold">
                Mejor ventana
              </text>
            </g>
          )}
          {/* bars: 4px rounded top, square at the baseline */}
          {rows.map((r, i) => {
            const cx = xOf(i) + slot / 2;
            const top = r.cloud === null ? null : y(Math.max(r.cloud, 1.5));
            return (
              <g key={r.at} onMouseEnter={() => setHover(i)}>
                <rect x={xOf(i)} y={TOP} width={slot} height={PLOT_H} fill="transparent" />
                {top !== null ? (
                  <path
                    d={`M${cx - barW / 2},${TOP + PLOT_H} V${top + 4} q0,-4 4,-4 h${barW - 8} q4,0 4,4 V${TOP + PLOT_H} Z`}
                    className={hover === i ? "fill-ink" : "fill-teal"}
                  />
                ) : (
                  <text x={cx} y={TOP + PLOT_H - 6} textAnchor="middle" className="fill-ink/60 font-mono text-[11px]">—</text>
                )}
                {(slot >= 30 || i % 2 === 0) && (
                  <text x={cx} y={H - BOTTOM + 20} textAnchor="middle" className="fill-ink font-mono text-[12px]">
                    {formatHour(r.at, tz)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        </div>
        {hover !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2 rounded-lg border-2 border-ink bg-cream px-3 py-1.5 font-mono text-[12px] shadow-retro"
            style={{ left: `clamp(8px, calc(${((xOf(hover) + slot / 2) / W) * 100}% - 60px), calc(100% - 140px))` }}
          >
            <strong className="font-display text-sm">{formatTime(rows[hover].at, tz)}</strong> · {rows[hover].cloud === null ? "sin dato" : `${rows[hover].cloud}% nubes`}
            {rows[hover].sun <= DARK ? " · noche cerrada" : ""}
          </div>
        )}
      </div>
      <details className="font-mono text-[13px]">
        <summary className="min-h-11 cursor-pointer content-center">Ver como tabla</summary>
        <table className="mt-2 w-full max-w-md border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-ink">
              <th scope="col" className="py-1.5">Hora</th>
              <th scope="col" className="py-1.5">Nubes</th>
              <th scope="col" className="py-1.5">Cielo</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.at} className="border-b border-ink/15">
                <td className="py-1">{formatTime(r.at, tz)}</td>
                <td className="py-1">{r.cloud === null ? "sin dato" : `${r.cloud}%`}</td>
                <td className="py-1">{r.sun <= DARK ? "noche cerrada" : r.sun < 0 ? "crepúsculo" : "de día"}{inWindow(r.at) ? " · mejor ventana" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
