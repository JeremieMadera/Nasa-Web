import type { Planet } from "@nasa-explorer/shared";
import { fmt } from "../../lib/format";
import { SUN } from "./SunCard";

/**
 * Circles drawn at their true relative diameters, sitting on one baseline. The Sun, at the same scale,
 * is far too big to fit: only the edge of it shows, on the left.
 */
export function SizeComparison({ planets, selected, onSelect }: { planets: Planet[]; selected: string; onSelect: (s: string) => void }) {
  const maxD = Math.max(...planets.map((p) => p.diameterKm));
  const MAX_PX = 290;
  const MIN_SLOT = 92;
  const GAP = 18;
  const BASE = 320;
  /** how much of the Sun's disc shows */
  const SUN_W = 120;
  const sunR = ((SUN.diameterKm / maxD) * MAX_PX) / 2;
  const sunSel = selected === SUN.slug;
  const selPlanet = planets.find((p) => p.slug === selected);

  let x = SUN_W + GAP * 2;
  const items = planets.map((p) => {
    const d = (p.diameterKm / maxD) * MAX_PX;
    const slot = Math.max(d, MIN_SLOT);
    const cx = x + slot / 2;
    x += slot + GAP;
    return { p, d, cx };
  });
  const width = x - GAP;

  return (
    <figure className="m-0 flex flex-col gap-3">
      <div tabIndex={0} role="region" aria-label="Comparación de tamaños, desplazable hacia los lados" className="overflow-x-auto rounded-[18px] border-2 border-ink bg-white p-4 shadow-[5px_5px_0_var(--color-ink)]">
        <svg viewBox={`-4 0 ${width + 8} ${BASE + 64}`} className="block h-auto w-full min-w-[860px]" role="img" aria-labelledby="size-title">
          <title id="size-title">Diámetro del Sol y de los ocho planetas a escala real</title>
          <defs>
            <clipPath id="sun-clip">
              <rect x={-4} y={0} width={SUN_W + 8} height={BASE} />
            </clipPath>
          </defs>
          <line x1={-4} x2={width + 4} y1={BASE} y2={BASE} className="stroke-ink/25" strokeWidth={1} />
          <g onClick={() => onSelect(SUN.slug)} className="cursor-pointer">
            <title>{`Sol: ${fmt(SUN.diameterKm)} km de diámetro (solo se ve el borde)`}</title>
            <circle
              clipPath="url(#sun-clip)"
              cx={SUN_W - sunR}
              cy={BASE / 2}
              r={sunR}
              fill={SUN.color}
              className="stroke-ink"
              strokeWidth={sunSel ? 4 : 2}
            />
            <text x={SUN_W / 2} y={BASE + 24} textAnchor="middle" className={`fill-ink font-display text-[15px] ${sunSel ? "font-extrabold" : "font-medium"}`}>
              {SUN.name}
            </text>
            <text x={SUN_W / 2} y={BASE + 44} textAnchor="middle" className="fill-ink font-mono text-[12px]">
              {fmt(SUN.diameterKm)} km
            </text>
          </g>
          {items.map(({ p, d, cx }) => {
            const isSel = p.slug === selected;
            return (
              <g key={p.slug} onClick={() => onSelect(p.slug)} className="cursor-pointer">
                <title>{`${p.name}: ${fmt(p.diameterKm)} km de diámetro`}</title>
                {/* hit target larger than the smallest marks */}
                <rect x={cx - 46} y={BASE - Math.max(d, 60)} width={92} height={Math.max(d, 60) + 60} fill="transparent" />
                <circle cx={cx} cy={BASE - d / 2} r={d / 2} fill={p.color} className="stroke-ink" strokeWidth={isSel ? 4 : 2} />
                <text x={cx} y={BASE + 24} textAnchor="middle" className={`fill-ink font-display text-[15px] ${isSel ? "font-extrabold" : "font-medium"}`}>
                  {p.name}
                </text>
                <text x={cx} y={BASE + 44} textAnchor="middle" className="fill-ink font-mono text-[12px]">
                  {fmt(p.diameterKm)} km
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="font-mono text-[13px]">
        Diámetros a escala real; del Sol solo cabe el borde.{" "}
        {selPlanet
          ? `El Sol es ${fmt(SUN.diameterKm / selPlanet.diameterKm)} veces más ancho que ${selPlanet.name}.`
          : "El Sol es 109 veces más ancho que la Tierra y casi 10 veces más que Júpiter."}
      </figcaption>
    </figure>
  );
}
