import type { Planet } from "@nasa-explorer/shared";
import { PLANET_TYPE, fmt, formatPeriodDays, formatRotation } from "../../lib/format";

export function PlanetTable({ planets }: { planets: Planet[] }) {
  return (
    <details className="group rounded-[18px] border-2 border-ink bg-white shadow-[5px_5px_0_var(--color-ink)]">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between px-6 text-xl font-extrabold">
        Todos los datos en una tabla
        <span aria-hidden="true" className="font-mono text-sm transition-transform group-open:rotate-90">→</span>
      </summary>
      <div className="overflow-x-auto border-t-2 border-ink">
        <table className="w-full min-w-[900px] border-collapse text-left text-[15px]">
          <thead className="bg-cream font-mono text-[12px]">
            <tr>
              {["Planeta", "Tipo", "Diámetro (km)", "Masa (10²⁴ kg)", "Distancia (M km)", "Año", "Rotación", "Lunas", "Temp. (°C)", "Gravedad (m/s²)"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {planets.map((p) => (
              <tr key={p.slug} className="border-t border-ink/15">
                <th scope="row" className="px-4 py-3 font-extrabold">{p.name}</th>
                <td className="px-4 py-3">{PLANET_TYPE[p.type]}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(p.diameterKm)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(p.mass, 3)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(p.distanceFromSunMkm, 1)}</td>
                <td className="px-4 py-3">{formatPeriodDays(p.orbitalPeriodDays)}</td>
                <td className="px-4 py-3">{formatRotation(p.rotationPeriodHours)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(p.moons)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(p.meanTemperatureC)}</td>
                <td className="px-4 py-3 text-right tabular-nums">{fmt(p.gravity, 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 border-t-2 border-ink px-6 py-3 font-mono text-[12px]">Fuente: NASA Planetary Fact Sheet. El número de lunas cambia cuando se confirman lunas nuevas.</p>
    </details>
  );
}
