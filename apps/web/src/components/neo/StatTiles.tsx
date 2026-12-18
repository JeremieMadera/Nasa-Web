import type { Asteroid } from "@nasa-explorer/shared";
import { fmt } from "../../lib/format";

export function StatTiles({ asteroids }: { asteroids: Asteroid[] }) {
  const hazardous = asteroids.filter((a) => a.hazardous).length;
  const closest = asteroids.reduce<Asteroid | undefined>((m, a) => (!m || a.missDistanceKm < m.missDistanceKm ? a : m), undefined);
  const fastest = asteroids.reduce<Asteroid | undefined>((m, a) => (!m || a.velocityKmS > m.velocityKmS ? a : m), undefined);
  const biggest = asteroids.reduce<Asteroid | undefined>((m, a) => (!m || a.diameterMaxM > m.diameterMaxM ? a : m), undefined);

  const tiles = [
    { label: "Objetos que pasan", value: fmt(asteroids.length), note: "en estos 7 días", tone: "bg-white" },
    { label: "Potencialmente peligrosos", value: fmt(hazardous), note: "por tamaño y órbita, no por riesgo de choque", tone: "bg-mustard" },
    closest && { label: "El más cercano", value: `${fmt(closest.missDistanceLunar, 1)} × Luna`, note: `${closest.name} · ${fmt(closest.missDistanceKm / 1e6, 2)} M km`, tone: "bg-white" },
    fastest && { label: "El más rápido", value: `${fmt(fastest.velocityKmS, 1)} km/s`, note: `${fastest.name} · ${fmt(fastest.velocityKmS * 3600)} km/h`, tone: "bg-white" },
    biggest && { label: "El más grande", value: `~${fmt(biggest.diameterMaxM)} m`, note: `${biggest.name} · entre ${fmt(biggest.diameterMinM)} y ${fmt(biggest.diameterMaxM)} m`, tone: "bg-white" },
  ].filter(Boolean) as { label: string; value: string; note: string; tone: string }[];

  return (
    <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-[18px]">
      {tiles.map((t) => (
        <div key={t.label} className={`flex flex-col gap-1.5 rounded-[18px] border-2 border-ink p-5 shadow-[5px_5px_0_var(--color-ink)] ${t.tone}`}>
          <dt className="font-mono text-[13px]">{t.label}</dt>
          <dd className="m-0 text-[32px] font-extrabold leading-none tracking-tight">{t.value}</dd>
          <dd className="m-0 font-mono text-[12px] leading-snug">{t.note}</dd>
        </div>
      ))}
    </dl>
  );
}
