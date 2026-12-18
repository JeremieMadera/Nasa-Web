import { useState } from "react";
import { useSearchParams } from "react-router";
import { api } from "../lib/api";
import { addDays, apodToday, formatLong } from "../lib/dates";
import { useFetch } from "../hooks/useFetch";
import { ErrorBox, Skeleton } from "../components/Status";
import { StatTiles } from "../components/neo/StatTiles";
import { ApproachChart } from "../components/neo/ApproachChart";
import { AsteroidTable } from "../components/neo/AsteroidTable";

const DAYS = 7; // NeoWs allows at most 7 days per request
const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export function AsteroidsPage() {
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
          <p className="m-0 font-mono text-[13px]">05 · ASTEROIDES</p>
          <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[64px]">Objetos cercanos a la Tierra</h1>
          <p className="m-0 max-w-[62ch] text-[19px] leading-relaxed">
            Asteroides que pasan cerca de nuestro planeta del {formatLong(start)} al {formatLong(end)}, según el seguimiento de la NASA.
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
          <StatTiles asteroids={feed.data.asteroids} />

          <section aria-labelledby="chart" className="flex flex-col gap-5">
            <h2 id="chart" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">¿A qué distancia pasan?</h2>
            <ApproachChart asteroids={feed.data.asteroids} start={start} days={DAYS} onPick={setPicked} />
          </section>

          <section aria-labelledby="list" className="flex flex-col gap-5">
            <h2 id="list" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">Todos los objetos</h2>
            <AsteroidTable asteroids={feed.data.asteroids} picked={picked} />
          </section>

          <aside className="rounded-[18px] border-2 border-ink bg-teal p-6 text-white shadow-[5px_5px_0_var(--color-ink)]">
            <h2 className="m-0 text-2xl font-extrabold">¿Qué significa “potencialmente peligroso”?</h2>
            <p className="m-0 mt-2 max-w-[70ch] leading-relaxed">
              Es una etiqueta técnica: el asteroide mide más de unos 140 m y su órbita se acerca a menos de 7,5 millones de km de la de la Tierra.
              No quiere decir que vaya a chocar: según la NASA, ningún asteroide conocido supone un riesgo significativo de impacto en los próximos 100 años.
            </p>
          </aside>
        </>
      )}
    </div>
  );
}
