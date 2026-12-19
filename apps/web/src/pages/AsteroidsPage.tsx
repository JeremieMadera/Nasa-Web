import { useState } from "react";
import { useSearchParams } from "react-router";
import { api } from "../lib/api";
import { addDays, apodToday, formatLong } from "../lib/dates";
import { useFetch } from "../hooks/useFetch";
import { ErrorBox, Skeleton } from "../components/Status";
import { StatTiles } from "../components/neo/StatTiles";
import { ApproachChart } from "../components/neo/ApproachChart";
import { AsteroidTable } from "../components/neo/AsteroidTable";
import { AsteroidCard } from "../components/neo/AsteroidCard";
import type { Asteroid } from "@nasa-explorer/shared";
import { usePageTitle } from "../hooks/usePageTitle";

const DAYS = 7; // NeoWs allows at most 7 days per request
const CLOSEST = 6;

/** The closest passes, plus any "potentially hazardous" one, nearest first. */
export function featured(asteroids: Asteroid[]): Asteroid[] {
  const byDistance = [...asteroids].sort((a, b) => a.missDistanceKm - b.missDistanceKm);
  const closest = byDistance.slice(0, CLOSEST);
  const watched = byDistance.filter((a) => a.hazardous && !closest.includes(a));
  return [...closest, ...watched].sort((a, b) => a.missDistanceKm - b.missDistanceKm);
}
const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function AsteroidsPage() {
  usePageTitle("Lo que pasa cerca");
  const [params, setParams] = useSearchParams();
  const today = apodToday();
  const start = isDate(params.get("desde")) ? params.get("desde")! : today;
  const end = addDays(start, DAYS - 1);
  const setStart = (d: string) => setParams(d === today ? {} : { desde: d });

  const feed = useFetch(`neo:${start}`, (s) => api.neo(start, end, s));
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <p className="m-0 font-mono text-[13px]">LO QUE PASA CERCA</p>
          <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[64px]">Lo que pasa cerca de la Tierra</h1>
          <p className="m-0 max-w-[62ch] text-[19px] leading-relaxed">
            Asteroides que pasan cerca de nuestro planeta del {formatLong(start)} al {formatLong(end)}, según el seguimiento de la NASA, explicados
            con comparaciones que se pueden imaginar.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
          <button type="button" onClick={() => setStart(addDays(start, -DAYS))} className="btn-retro min-h-11 bg-white px-4 text-[15px]">← Semana anterior</button>
          <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white px-4 shadow-retro">
            Desde
            <input type="date" value={start} onChange={(e) => isDate(e.target.value) && setStart(e.target.value)} className="bg-transparent outline-none" />
          </label>
          <button type="button" onClick={() => setStart(addDays(start, DAYS))} className="btn-retro min-h-11 bg-white px-4 text-[15px]">Semana siguiente →</button>
          {start !== today && <button type="button" onClick={() => setStart(today)} className="btn-retro min-h-11 bg-mustard px-4 text-[15px] text-ink">Hoy</button>}
        </div>
      </header>

      {feed.error ? (
        <ErrorBox message={feed.error} onRetry={feed.retry} />
      ) : feed.loading || !feed.data ? (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-[18px]">
            {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-36" />)}
          </div>
          <Skeleton className="h-96 w-full" />
        </>
      ) : (
        <>
          <aside aria-labelledby="worry" className="flex flex-col gap-2 rounded-[18px] border-2 border-ink bg-teal p-6 text-white shadow-[5px_5px_0_var(--color-ink)]">
            <h2 id="worry" className="m-0 text-2xl font-extrabold">¿Hay que preocuparse?</h2>
            <p className="m-0 max-w-[70ch] leading-relaxed">
              No. “Cerca” en el espacio sigue siendo muy lejos: la mayoría pasa a varias veces la distancia de la Luna. Según la NASA, ningún
              asteroide conocido tiene un riesgo significativo de chocar con la Tierra en los próximos 100 años.
            </p>
            <p className="m-0 max-w-[70ch] leading-relaxed">
              Y no los busques esta noche: casi ninguno se puede ver a simple vista, ni siquiera los más cercanos. Se descubren y siguen con telescopios.
            </p>
          </aside>

          <StatTiles asteroids={feed.data.asteroids} />

          <section aria-labelledby="closest" className="flex flex-col gap-5">
            <h2 id="closest" className="m-0 text-[36px] font-extrabold tracking-[-0.03em] md:text-[44px]">Los que pasan más cerca</h2>
            {feed.data.asteroids.length === 0 ? (
              <p className="m-0">Ningún asteroide registrado pasa cerca en estas fechas.</p>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-[18px]">
                {featured(feed.data.asteroids).map((a) => <AsteroidCard key={a.id} asteroid={a} />)}
              </div>
            )}
          </section>

          <section aria-labelledby="data" className="flex flex-col gap-10">
            <div className="flex flex-col gap-2">
              <h2 id="data" className="m-0 text-[36px] font-extrabold tracking-[-0.03em] md:text-[44px]">Datos completos</h2>
              <p className="m-0 max-w-[62ch] leading-relaxed">Todos los objetos de la semana, para quien quiera las cifras exactas.</p>
            </div>
            <div className="flex flex-col gap-5">
              <h3 className="m-0 text-2xl font-extrabold">¿A qué distancia pasan?</h3>
              <ApproachChart asteroids={feed.data.asteroids} start={start} days={DAYS} onPick={setPicked} />
            </div>
            <div className="flex flex-col gap-5">
              <h3 className="m-0 text-2xl font-extrabold">Todos los objetos</h3>
              <AsteroidTable asteroids={feed.data.asteroids} picked={picked} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
