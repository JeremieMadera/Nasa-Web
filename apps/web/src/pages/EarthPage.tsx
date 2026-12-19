import { Suspense, lazy, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { api } from "../lib/api";
import { addDays, apodToday } from "../lib/dates";
import { fmt, formatDate } from "../lib/format";
import { useFetch } from "../hooks/useFetch";
import { ErrorBox, Skeleton } from "../components/Status";
import { EpicViewer } from "../components/earth/EpicViewer";
import { CATEGORIES, OTHER, categoryOf } from "../components/earth/categories";
import { usePageTitle } from "../hooks/usePageTitle";

const EventsMap = lazy(() => import("../components/earth/EventsMap"));
const PERIODS = [7, 30, 90] as const;
const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function EarthPage() {
  usePageTitle("La Tierra desde el espacio");
  const [params, setParams] = useSearchParams();
  const epicDate = isDate(params.get("fecha")) ? params.get("fecha")! : undefined;
  const setParam = (k: string, v?: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  const epic = useFetch(`epic:${epicDate ?? "latest"}`, (s) => api.epic(epicDate, s));
  const shownDay = epic.data?.[0]?.date.slice(0, 10) ?? epicDate;

  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [category, setCategory] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const events = useFetch(`eonet:${days}`, (s) => api.earthEvents(days, s));

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events.data ?? []) {
      const id = categoryOf(e.category).id;
      m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [events.data]);
  const visible = (events.data ?? []).filter((e) => !category || categoryOf(e.category).id === category);
  const legend = [...CATEGORIES, OTHER].filter((c) => counts.get(c.id));

  return (
    <div className="flex flex-col gap-16">
      <header className="flex flex-col gap-2">
        <p className="m-0 font-mono text-[13px]">EXPLORAR · TIERRA</p>
        <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[64px]">La Tierra vista desde el espacio</h1>
      </header>

      <section aria-labelledby="epic" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="epic" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">El planeta entero</h2>
            {shownDay && <p className="m-0 font-mono text-[13px]">Fotos del {formatDate(shownDay)}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
            <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white px-4 shadow-retro">
              Día
              <input
                type="date"
                min="2015-06-13"
                max={apodToday()}
                value={shownDay ?? ""}
                onChange={(e) => isDate(e.target.value) && setParam("fecha", e.target.value)}
                className="bg-transparent outline-none"
              />
            </label>
            {shownDay && (
              <button type="button" onClick={() => setParam("fecha", addDays(shownDay, -1))} className="btn-retro min-h-11 bg-white px-4 text-[15px]">← Día anterior</button>
            )}
            {epicDate && <button type="button" onClick={() => setParam("fecha")} className="btn-retro min-h-11 bg-mustard px-4 text-[15px] text-ink">Lo más reciente</button>}
          </div>
        </div>
        {epic.error ? (
          <ErrorBox message={epic.error} onRetry={epic.retry} />
        ) : epic.loading || !epic.data ? (
          <Skeleton className="h-[480px] w-full" />
        ) : epic.data.length === 0 ? (
          <div className="rounded-[18px] border-2 border-ink bg-white p-8 shadow-retro">
            <p className="m-0 text-xl font-extrabold">No hay fotos de ese día</p>
            <p className="m-0 mt-2">EPIC no siempre publica imágenes todos los días. Prueba con otro.</p>
          </div>
        ) : (
          <EpicViewer images={epic.data} />
        )}
      </section>

      <section aria-labelledby="events" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="events" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">Fenómenos naturales activos</h2>
            <p className="m-0 font-mono text-[13px]">Seguidos por el sistema EONET de la NASA</p>
          </div>
          <div role="group" aria-label="Periodo" className="flex rounded-full border-2 border-ink bg-white p-1 font-mono text-[13px] shadow-retro">
            {PERIODS.map((d) => (
              <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)} className={`min-h-9 rounded-full px-4 ${days === d ? "bg-ink text-cream" : ""}`}>
                {d} días
              </button>
            ))}
          </div>
        </div>

        {events.error ? (
          <ErrorBox message={events.error} onRetry={events.retry} />
        ) : events.loading || !events.data ? (
          <Skeleton className="h-[520px] w-full" />
        ) : (
          <>
            <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-2 font-mono text-sm">
              <button type="button" aria-pressed={!category} onClick={() => setCategory(null)} className={`min-h-11 rounded-full border-2 border-ink px-4 ${!category ? "bg-ink text-cream" : "bg-white hover:bg-ink/10"}`}>
                Todos ({fmt(events.data.length)})
              </button>
              {legend.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={category === c.id}
                  onClick={() => setCategory(category === c.id ? null : c.id)}
                  className={`flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 ${category === c.id ? "bg-ink text-cream" : "bg-white hover:bg-ink/10"}`}
                >
                  <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border-2 border-ink" style={{ background: c.color }} />
                  {c.label} ({fmt(counts.get(c.id) ?? 0)})
                </button>
              ))}
            </div>

            <div className="relative z-0 h-[clamp(360px,60vh,560px)] overflow-hidden rounded-3xl border-[3px] border-ink shadow-retro-lg">
              <Suspense fallback={<Skeleton className="h-full w-full rounded-none" />}>
                <EventsMap events={visible} focus={focus} />
              </Suspense>
            </div>

            {visible.length === 0 ? (
              <p className="m-0">No hay fenómenos activos de este tipo en el periodo elegido.</p>
            ) : (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-[14px] p-0">
                {visible.map((e) => {
                  const c = categoryOf(e.category);
                  return (
                    <li key={e.id} className={`flex flex-col gap-2 rounded-[16px] border-2 border-ink bg-white p-4 ${focus === e.id ? "ring-4 ring-mustard" : ""}`}>
                      <span className="flex items-center gap-2 font-mono text-[12px]">
                        <span aria-hidden="true" className="h-3 w-3 rounded-full border-2 border-ink" style={{ background: c.color }} />
                        {c.label} · {formatDate(e.date)}
                      </span>
                      <span className="text-[17px] font-extrabold leading-tight">{e.title}</span>
                      <span className="mt-auto flex flex-wrap gap-3 pt-1 font-mono text-[13px]">
                        {e.coordinates && (
                          <button type="button" onClick={() => { setFocus(e.id); document.getElementById("events")?.scrollIntoView({ block: "start" }); }} className="min-h-9 underline">
                            Ver en el mapa
                          </button>
                        )}
                        {e.sourceUrl && <a href={e.sourceUrl} target="_blank" rel="noreferrer" className="flex min-h-9 items-center underline">Fuente ↗</a>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}
