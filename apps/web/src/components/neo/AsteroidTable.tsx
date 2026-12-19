import { useEffect, useMemo, useRef, useState } from "react";
import type { Asteroid } from "@nasa-explorer/shared";
import { fmt, formatDateTimeUtc } from "../../lib/format";
import { HazardMark } from "./HazardMark";
import { FavoriteButton } from "../../favorites/FavoriteButton";
import { asteroidFavorite } from "../../favorites/items";

type Key = "approachAt" | "name" | "diameterMaxM" | "velocityKmS" | "missDistanceKm";

const COLUMNS: { key: Key; label: string; numeric?: boolean }[] = [
  { key: "name", label: "Nombre" },
  { key: "approachAt", label: "Máxima aproximación" },
  { key: "diameterMaxM", label: "Diámetro estimado", numeric: true },
  { key: "velocityKmS", label: "Velocidad", numeric: true },
  { key: "missDistanceKm", label: "Distancia de paso", numeric: true },
];

export function AsteroidTable({ asteroids, picked }: { asteroids: Asteroid[]; picked: string | null }) {
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "approachAt", dir: 1 });
  const [onlyHazardous, setOnlyHazardous] = useState(false);
  const pickedRow = useRef<HTMLTableRowElement>(null);

  const rows = useMemo(() => {
    const list = onlyHazardous ? asteroids.filter((a) => a.hazardous) : asteroids;
    return [...list].sort((a, b) => {
      const va = a[sort.key];
      const vb = b[sort.key];
      return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * sort.dir;
    });
  }, [asteroids, sort, onlyHazardous]);

  useEffect(() => {
    if (picked) pickedRow.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [picked]);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 self-start rounded-full border-2 border-ink bg-white px-4 font-mono text-sm shadow-retro">
        <input type="checkbox" checked={onlyHazardous} onChange={(e) => setOnlyHazardous(e.target.checked)} className="h-4 w-4 accent-[var(--color-rust)]" />
        Solo potencialmente peligrosos
      </label>
      <div className="overflow-x-auto rounded-[18px] border-2 border-ink bg-white shadow-[5px_5px_0_var(--color-ink)]">
        <table className="w-full min-w-[820px] border-collapse text-left text-[15px]">
          <caption className="sr-only">Asteroides que pasan cerca de la Tierra. Pulsa un encabezado para ordenar.</caption>
          <thead className="bg-cream font-mono text-[12px]">
            <tr>
              {COLUMNS.map((c) => {
                const active = sort.key === c.key;
                return (
                  <th key={c.key} scope="col" aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={c.numeric ? "text-right" : ""}>
                    <button
                      type="button"
                      onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? ((-s.dir) as 1 | -1) : 1 }))}
                      className={`flex min-h-11 w-full items-center gap-1 px-4 font-medium ${c.numeric ? "justify-end" : ""}`}
                    >
                      {c.label}
                      <span aria-hidden="true" className={active ? "" : "opacity-30"}>{active && sort.dir === -1 ? "↓" : "↑"}</span>
                    </button>
                  </th>
                );
              })}
              <th scope="col" className="px-4 font-medium">Estado</th>
              <th scope="col" className="px-2 font-medium"><span className="sr-only">Seguir</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const isPicked = a.id === picked;
              return (
                <tr key={a.id} ref={isPicked ? pickedRow : undefined} className={`border-t border-ink/15 ${isPicked ? "bg-mustard/40" : ""}`}>
                  <th scope="row" className="px-4 py-3 font-extrabold">
                    <a href={a.jplUrl} target="_blank" rel="noreferrer" className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink">{a.name}</a>
                  </th>
                  <td className="px-4 py-3 font-mono text-[13px]">{formatDateTimeUtc(a.approachAt)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(a.diameterMinM)}–{fmt(a.diameterMaxM)} m</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmt(a.velocityKmS, 1)} km/s</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {fmt(a.missDistanceKm / 1e6, 2)} M km
                    <span className="block font-mono text-[12px]">{fmt(a.missDistanceLunar, 1)} × Luna</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2 whitespace-nowrap font-mono text-[13px]">
                      <HazardMark hazardous={a.hazardous} />
                      {a.hazardous ? "Potencialmente peligroso" : "No peligroso"}
                    </span>
                  </td>
                  <td className="px-2 py-1">
                    <FavoriteButton item={asteroidFavorite(a)} variant="compact" verb="follow" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="m-0 border-t border-ink/15 p-6">Ningún objeto potencialmente peligroso en estas fechas.</p>}
      </div>
    </div>
  );
}
