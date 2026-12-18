import type { Planet } from "@nasa-explorer/shared";
import { FavoriteButton } from "../../favorites/FavoriteButton";
import { planetFavorite } from "../../favorites/items";
import { PLANET_TYPE, fmt, formatPeriodDays, formatRotation, times } from "../../lib/format";

export function PlanetCard({ planet, earth }: { planet: Planet; earth?: Planet }) {
  const rel = (v: number, e?: number) => (earth && planet.slug !== "earth" && e ? times(v, e) : undefined);
  const stats: { label: string; value: string; note?: string }[] = [
    { label: "Diámetro", value: `${fmt(planet.diameterKm)} km`, note: rel(planet.diameterKm, earth?.diameterKm) },
    { label: "Masa", value: `${fmt(planet.mass, 3)} × 10²⁴ kg`, note: rel(planet.mass, earth?.mass) },
    { label: "Distancia al Sol", value: `${fmt(planet.distanceFromSunMkm, 1)} M km`, note: `${fmt(planet.distanceFromSunMkm / 149.6, 2)} UA` },
    { label: "Año (órbita)", value: formatPeriodDays(planet.orbitalPeriodDays) },
    { label: "Rotación", value: formatRotation(planet.rotationPeriodHours) },
    { label: "Lunas", value: fmt(planet.moons) },
    { label: "Temperatura media", value: `${fmt(planet.meanTemperatureC)} °C` },
    { label: "Gravedad", value: `${fmt(planet.gravity, 1)} m/s²`, note: rel(planet.gravity, earth?.gravity) },
  ];

  return (
    <article aria-live="polite" className="flex flex-col gap-5 rounded-[18px] border-2 border-ink bg-white p-6 shadow-[5px_5px_0_var(--color-ink)]">
      <div className="flex flex-wrap items-center gap-4">
        <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
          <circle cx="28" cy="28" r="24" fill={planet.color} className="stroke-ink" strokeWidth="3" />
        </svg>
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[13px]">
            {String(planet.order).padStart(2, "0")} · {PLANET_TYPE[planet.type]}
          </span>
          <h2 className="m-0 text-[40px] font-extrabold leading-none tracking-tight">{planet.name}</h2>
        </div>
        <div className="ml-auto"><FavoriteButton item={planetFavorite(planet)} /></div>
      </div>
      <p className="m-0 max-w-[62ch] text-[17px] leading-relaxed">{planet.description}</p>
      <dl className="m-0 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border-2 border-ink/15 bg-cream/60 px-4 py-3">
            <dt className="font-mono text-[12px]">{s.label}</dt>
            <dd className="m-0 mt-1 text-lg font-extrabold leading-tight">{s.value}</dd>
            {s.note && <dd className="m-0 font-mono text-[12px]">{s.note}{s.label !== "Distancia al Sol" ? " la Tierra" : ""}</dd>}
          </div>
        ))}
      </dl>
    </article>
  );
}
