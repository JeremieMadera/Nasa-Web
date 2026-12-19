import { useMemo, useState } from "react";
import type { Asteroid } from "@nasa-explorer/shared";
import { addDays } from "../../lib/dates";
import { fmt } from "../../lib/format";

const W = 1100;
const LEFT = 120;
const RIGHT = 30;
const TOP = 40;
const ROW = 46;

interface Props {
  asteroids: Asteroid[];
  start: string;
  days: number;
  onPick: (id: string) => void;
}

/** One row per day; each asteroid placed by miss distance (lunar distances, log scale). */
export function ApproachChart({ asteroids, start, days, onPick }: Props) {
  const [hover, setHover] = useState<{ a: Asteroid; x: number; y: number } | null>(null);
  const dates = useMemo(() => Array.from({ length: days }, (_, i) => addDays(start, i)), [start, days]);

  const lds = asteroids.map((a) => a.missDistanceLunar);
  // Always include 1 LD so the Moon reference is on the axis.
  const min = Math.min(0.5, ...lds.map((v) => v * 0.8));
  const max = Math.max(10, ...lds.map((v) => v * 1.25));
  const lmin = Math.log10(min);
  const lmax = Math.log10(max);
  const x = (ld: number) => LEFT + ((Math.log10(ld) - lmin) / (lmax - lmin)) * (W - LEFT - RIGHT);
  const ticks = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500].filter((t) => t >= min && t <= max);
  const height = TOP + dates.length * ROW + 46;

  return (
    <figure className="m-0 flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[13px]">
        <span>Distancia de paso, en distancias Tierra–Luna (escala logarítmica)</span>
        <span className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.5" className="fill-teal stroke-ink" strokeWidth="1.5" /></svg>
          No peligroso
        </span>
        <span className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.5 13 12.5H1z" className="fill-rust stroke-ink" strokeWidth="1.5" strokeLinejoin="round" /></svg>
          Potencialmente peligroso
        </span>
      </figcaption>
      <p className="m-0 font-mono text-[12px] sm:hidden" aria-hidden="true">Desliza el gráfico hacia los lados para verlo entero →</p>
      <div tabIndex={0} role="region" aria-label="Gráfico de distancias, desplazable hacia los lados" className="overflow-x-auto rounded-[18px] border-2 border-ink bg-white p-4 shadow-[5px_5px_0_var(--color-ink)]">
       <div className="relative min-w-[640px]">
        <svg viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full" role="img" aria-label="Distancia de paso de cada asteroide por día. Los datos completos están en la tabla de abajo." onMouseLeave={() => setHover(null)}>
          {/* gridlines + ticks */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={TOP - 8} y2={TOP + dates.length * ROW} className="stroke-ink/10" strokeWidth={1} />
              <text x={x(t)} y={TOP + dates.length * ROW + 22} textAnchor="middle" className="fill-ink font-mono text-[12px]">{fmt(t, 2)}</text>
            </g>
          ))}
          {/* the Moon */}
          <line x1={x(1)} x2={x(1)} y1={TOP - 14} y2={TOP + dates.length * ROW} className="stroke-ink" strokeWidth={1.5} strokeDasharray="4 4" />
          <text x={x(1)} y={TOP - 20} textAnchor="middle" className="fill-ink font-display text-[13px] font-extrabold">Luna</text>

          {dates.map((d, i) => {
            const y = TOP + i * ROW + ROW / 2;
            const day = new Date(`${d}T12:00:00Z`);
            return (
              <g key={d}>
                <line x1={LEFT} x2={W - RIGHT} y1={y} y2={y} className="stroke-ink/15" strokeWidth={1} />
                <text x={LEFT - 14} y={y + 4} textAnchor="end" className="fill-ink font-mono text-[12px]">
                  {day.toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })}
                </text>
              </g>
            );
          })}

          {/* hazardous drawn last so a neighbour never hides one */}
          {[...asteroids].sort((a, b) => Number(a.hazardous) - Number(b.hazardous)).map((a) => {
            const row = dates.indexOf(a.approachAt.slice(0, 10));
            if (row < 0) return null;
            const cx = x(a.missDistanceLunar);
            const cy = TOP + row * ROW + ROW / 2;
            const show = () => setHover({ a, x: cx, y: cy });
            return (
              <g key={a.id} onMouseEnter={show} onClick={() => onPick(a.id)} className="cursor-pointer">
                <circle cx={cx} cy={cy} r={14} fill="transparent" />
                {a.hazardous ? (
                  <path d={`M${cx} ${cy - 8} L${cx + 8} ${cy + 6} L${cx - 8} ${cy + 6}Z`} className="fill-rust stroke-white" strokeWidth={2} strokeLinejoin="round" />
                ) : (
                  <circle cx={cx} cy={cy} r={6} className="fill-teal stroke-white" strokeWidth={2} />
                )}
              </g>
            );
          })}
        </svg>

        {hover && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 w-64 -translate-x-1/2 -translate-y-full rounded-xl border-2 border-ink bg-cream p-3 shadow-retro"
            style={{ left: `${(hover.x / W) * 100}%`, top: `calc(${(hover.y / height) * 100}% - 14px)` }}
          >
            <p className="m-0 text-[15px] font-extrabold leading-tight">{hover.a.name}</p>
            <dl className="m-0 mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 font-mono text-[12px]">
              <dt>Distancia</dt><dd className="m-0">{fmt(hover.a.missDistanceLunar, 1)} × Luna</dd>
              <dt>Tamaño</dt><dd className="m-0">{fmt(hover.a.diameterMinM)}–{fmt(hover.a.diameterMaxM)} m</dd>
              <dt>Velocidad</dt><dd className="m-0">{fmt(hover.a.velocityKmS, 1)} km/s</dd>
            </dl>
          </div>
        )}
       </div>
      </div>
    </figure>
  );
}
