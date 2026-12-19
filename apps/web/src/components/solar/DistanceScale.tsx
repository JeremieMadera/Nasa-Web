import { useState } from "react";
import type { Planet } from "@nasa-explorer/shared";
import { fmt } from "../../lib/format";

const W = 1100;
const PAD_L = 40;
const PAD_R = 70;
const AXIS_Y = 150;
const AU_MKM = 149.6;

/** Planets placed by distance from the Sun on a linear or logarithmic axis. */
export function DistanceScale({ planets, selected, onSelect }: { planets: Planet[]; selected: string; onSelect: (s: string) => void }) {
  const [log, setLog] = useState(false);
  const maxD = Math.max(...planets.map((p) => p.distanceFromSunMkm));
  const inner = W - PAD_L - PAD_R;

  const LOG_MIN = 40;
  const LOG_MAX = 6000;
  const xOf = (mkm: number) =>
    log
      ? PAD_L + ((Math.log10(mkm) - Math.log10(LOG_MIN)) / (Math.log10(LOG_MAX) - Math.log10(LOG_MIN))) * inner
      : PAD_L + (mkm / (maxD * 1.02)) * inner;

  const ticks = log ? [50, 100, 500, 1000, 5000] : [0, 1000, 2000, 3000, 4000];

  return (
    <figure className="m-0 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <figcaption className="font-mono text-[13px]">
          Distancia media al Sol, en millones de km {log ? "(escala logarítmica)" : "(escala lineal)"}
        </figcaption>
        <div role="group" aria-label="Tipo de escala" className="flex rounded-full border-2 border-ink bg-white p-1 font-mono text-[13px]">
          {[false, true].map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={log === v}
              onClick={() => setLog(v)}
              className={`min-h-9 rounded-full px-4 ${log === v ? "bg-ink text-cream" : ""}`}
            >
              {v ? "Logarítmica" : "Lineal"}
            </button>
          ))}
        </div>
      </div>
      <div tabIndex={0} role="region" aria-label="Escala de distancias al Sol, desplazable hacia los lados" className="overflow-x-auto rounded-[18px] border-2 border-ink bg-white p-4 shadow-[5px_5px_0_var(--color-ink)]">
        <svg viewBox={`0 0 ${W} 200`} className="block h-auto w-full min-w-[760px]" role="img" aria-labelledby="dist-title">
          <title id="dist-title">Distancia media de cada planeta al Sol</title>
          {/* Sun at the origin on the linear scale */}
          {!log && <circle cx={PAD_L} cy={AXIS_Y} r={12} className="fill-mustard stroke-ink" strokeWidth={2} />}
          <line x1={PAD_L} x2={W - PAD_R + 20} y1={AXIS_Y} y2={AXIS_Y} className="stroke-ink" strokeWidth={2} />
          {ticks.map((t) => (
            <g key={t}>
              <line x1={xOf(t || 0.0001)} x2={xOf(t || 0.0001)} y1={AXIS_Y + 4} y2={AXIS_Y + 10} className="stroke-ink" strokeWidth={1.5} />
              <text x={xOf(t || 0.0001)} y={AXIS_Y + 28} textAnchor="middle" className="fill-ink font-mono text-[12px]">
                {fmt(t)}
              </text>
            </g>
          ))}
          {planets.map((p) => {
            const x = xOf(p.distanceFromSunMkm);
            // Linear scale crowds the four inner planets: stack their labels on a staircase.
            const row = !log && p.order <= 4 ? 5 - p.order : 0;
            const labelY = AXIS_Y - 26 - row * 22;
            const isSel = p.slug === selected;
            return (
              <g key={p.slug} onClick={() => onSelect(p.slug)} className="cursor-pointer">
                <title>{`${p.name}: ${fmt(p.distanceFromSunMkm, 1)} millones de km (${fmt(p.distanceFromSunMkm / AU_MKM, 2)} UA)`}</title>
                <line x1={x} x2={x} y1={labelY + 4} y2={AXIS_Y - 9} className="stroke-ink/40" strokeWidth={1} />
                <circle cx={x} cy={AXIS_Y} r={isSel ? 10 : 8} fill={p.color} className="stroke-ink" strokeWidth={2} />
                <text x={x + (row ? 4 : 0)} y={labelY} textAnchor={row ? "start" : "middle"} className={`fill-ink font-display text-[14px] ${isSel ? "font-extrabold" : "font-medium"}`}>
                  {p.name}
                </text>
                <rect x={x - 14} y={labelY - 16} width={row ? 90 : 28} height={AXIS_Y - labelY + 30} fill="transparent" />
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}
