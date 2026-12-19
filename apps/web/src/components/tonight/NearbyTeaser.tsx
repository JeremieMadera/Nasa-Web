import { Link } from "react-router";
import type { Asteroid } from "@nasa-explorer/shared";
import { compareDistance, compareSize } from "@nasa-explorer/shared";
import { api } from "../../lib/api";
import { useFetch } from "../../hooks/useFetch";
import { addDays, apodToday } from "../../lib/dates";
import { fmt } from "../../lib/format";

/** "Lo que pasa cerca": this week's closest asteroid, in plain words, with a link to the full page. */
export function NearbyTeaser() {
  const start = apodToday();
  const { data } = useFetch(`neo:${start}`, (s) => api.neo(start, addDays(start, 6), s));
  const closest = data?.asteroids.reduce<Asteroid | undefined>((m, a) => (!m || a.missDistanceKm < m.missDistanceKm ? a : m), undefined);

  return (
    <section aria-labelledby="nearby" className="flex flex-col gap-5 rounded-[22px] border-2 border-ink bg-ink p-6 text-cream shadow-retro-lg md:p-8">
      <p className="m-0 font-mono text-[13px]">LO QUE PASA CERCA</p>
      <h2 id="nearby" className="m-0 text-[36px] font-extrabold tracking-[-0.03em] md:text-[44px]">
        {data ? `${fmt(data.count)} asteroides pasan cerca de la Tierra esta semana` : "Asteroides cerca de la Tierra esta semana"}
      </h2>
      {closest && (
        <p className="m-0 max-w-[62ch] text-[19px] leading-relaxed">
          El más cercano, {closest.name}, pasa {compareDistance(closest.missDistanceLunar)} y es {compareSize((closest.diameterMinM + closest.diameterMaxM) / 2)}.
          Casi ninguno se puede ver a simple vista, y “cerca” en el espacio sigue siendo muy lejos.
        </p>
      )}
      <Link to="/asteroides" className="btn-retro self-start bg-mustard text-ink">
        Ver los asteroides explicados →
      </Link>
    </section>
  );
}
