import type { Asteroid } from "@nasa-explorer/shared";
import { explainAsteroid } from "@nasa-explorer/shared";
import { fmt, formatDateTimeUtc } from "../../lib/format";
import { FavoriteButton } from "../../favorites/FavoriteButton";
import { asteroidFavorite } from "../../favorites/items";
import { HazardMark } from "./HazardMark";

/**
 * Where an asteroid passes, on a log scale from Earth: the Moon's distance is always marked,
 * so "8 times the Moon" has something to be measured against. Decorative: the text says it all.
 */
function DistanceRule({ lunar }: { lunar: number }) {
  const max = Math.max(10, lunar * 1.3);
  const x = (ld: number) => 8 + (Math.log10(1 + ld) / Math.log10(1 + max)) * 284;
  return (
    <svg viewBox="0 0 300 36" className="block h-auto w-full" aria-hidden="true">
      <line x1={8} x2={292} y1={19} y2={19} className="stroke-ink/25" strokeWidth={1} />
      <circle cx={8} cy={19} r={6} className="fill-teal stroke-ink" strokeWidth={1.5} />
      <circle cx={x(1)} cy={19} r={3.5} className="fill-cream stroke-ink" strokeWidth={1.5} />
      <text x={x(1)} y={7} textAnchor="middle" className="fill-ink font-mono text-[9px]">Luna</text>
      <text x={2} y={35} className="fill-ink font-mono text-[9px]">Tierra</text>
      <circle cx={x(lunar)} cy={19} r={4.5} className="fill-rust stroke-ink" strokeWidth={1.5} />
    </svg>
  );
}

export function AsteroidCard({ asteroid: a }: { asteroid: Asteroid }) {
  const e = explainAsteroid(a);
  return (
    <article className="flex flex-col gap-3 rounded-[18px] border-2 border-ink bg-white p-5 shadow-[5px_5px_0_var(--color-ink)]">
      <header className="flex flex-col gap-1">
        <h3 className="m-0 text-[26px] font-extrabold leading-none tracking-tight">{a.name}</h3>
        <p className="m-0 font-mono text-[12px]">Máxima aproximación: {formatDateTimeUtc(a.approachAt)}</p>
      </header>

      <p className="m-0 text-[19px] font-extrabold leading-snug first-letter:uppercase">Pasa {e.distance}.</p>
      <DistanceRule lunar={a.missDistanceLunar} />

      <dl className="m-0 grid gap-2 text-[15px] leading-snug">
        <div>
          <dt className="font-mono text-[12px]">Tamaño</dt>
          <dd className="m-0 first-letter:uppercase">
            {e.size} <span className="font-mono text-[12px]">(entre {fmt(a.diameterMinM)} y {fmt(a.diameterMaxM)} m)</span>
          </dd>
        </div>
        <div>
          <dt className="font-mono text-[12px]">Velocidad</dt>
          <dd className="m-0 first-letter:uppercase">{e.speed}</dd>
        </div>
      </dl>

      <div className={`flex flex-col gap-1 rounded-xl border-2 border-ink p-3 ${e.risk.level === "watched" ? "bg-mustard/50" : "bg-cream"}`}>
        <p className="m-0 flex items-center gap-2 font-extrabold">
          <HazardMark hazardous={a.hazardous} /> {e.risk.title}
        </p>
        <p className="m-0 text-[14px] leading-snug">{e.risk.text}</p>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
        <a href={a.jplUrl} target="_blank" rel="noreferrer" className="font-mono text-[13px] underline underline-offset-4">
          Órbita en JPL <span className="sr-only">(abre en otra pestaña)</span>
        </a>
        <FavoriteButton item={asteroidFavorite(a)} verb="follow" />
      </div>
    </article>
  );
}
