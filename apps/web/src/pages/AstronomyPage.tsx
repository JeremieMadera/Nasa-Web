import { useSearchParams } from "react-router";
import type { Apod } from "@nasa-explorer/shared";
import { api } from "../lib/api";
import { FIRST_APOD, addDays, apodToday, formatLong } from "../lib/dates";
import { useFetch } from "../hooks/useFetch";
import { ApodMedia } from "../components/ApodMedia";
import { ApodText } from "../components/ApodText";
import { RetroPlanet } from "../components/Illustrations";
import { ErrorBox, Skeleton } from "../components/Status";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { apodFavorite } from "../favorites/items";
import { usePageTitle } from "../hooks/usePageTitle";

const ARCHIVE_DAYS = 12;

export function AstronomyPage() {
  usePageTitle("Imagen del día");
  const [params, setParams] = useSearchParams();
  const today = apodToday();
  const requested = params.get("fecha");
  const date = requested && requested >= FIRST_APOD && requested <= today ? requested : today;

  const setDate = (d: string) => setParams(d === today ? {} : { fecha: d });

  const apod = useFetch(`apod:${date}`, (s) => api.apod(date === today ? undefined : date, s));

  const rangeStart = addDays(date, -(ARCHIVE_DAYS - 1)) < FIRST_APOD ? FIRST_APOD : addDays(date, -(ARCHIVE_DAYS - 1));
  const archive = useFetch(`range:${rangeStart}:${date}`, (s) => api.apodRange(rangeStart, date, s));

  return (
    <div className="flex flex-col gap-14">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <p className="m-0 font-mono text-[13px]">EXPLORAR · ASTRONOMÍA</p>
          <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[64px]">Imagen del día</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
          <button type="button" onClick={() => setDate(addDays(date, -1))} disabled={date <= FIRST_APOD} aria-label="Día anterior" className="btn-retro min-h-11 bg-white px-4 text-base">←</button>
          <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white px-4 shadow-retro">
            Fecha
            <input type="date" value={date} min={FIRST_APOD} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} className="bg-transparent outline-none" />
          </label>
          <button type="button" onClick={() => setDate(addDays(date, 1))} disabled={date >= today} aria-label="Día siguiente" className="btn-retro min-h-11 bg-white px-4 text-base">→</button>
        </div>
      </header>

      <section className="flex flex-col gap-8">
        {apod.error ? (
          <ErrorBox message={apod.error} onRetry={apod.retry} />
        ) : (
          <>
            <ApodMedia apod={apod.loading ? undefined : apod.data} shape="frame" />
            {apod.loading || !apod.data ? (
              <Skeleton className="h-40 w-full" />
            ) : (
              <div className="flex flex-wrap gap-x-12 gap-y-4">
                <div className="flex flex-[1_1_320px] flex-col gap-2">
                  <p className="m-0 font-mono text-[13px]">{formatLong(apod.data.date)}</p>
                  <h2 className="m-0 text-4xl font-extrabold leading-none tracking-tight">{apod.data.title}</h2>
                  <div className="mt-3"><FavoriteButton item={apodFavorite(apod.data)} /></div>
                </div>
                <div className="flex-[2_1_480px]">
                  <ApodText apod={apod.data} clamp={false} />
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="archivo" className="flex flex-col gap-5">
        <h2 id="archivo" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">Días anteriores</h2>
        {archive.error ? (
          <ErrorBox message={archive.error} onRetry={archive.retry} />
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-[18px]">
            {archive.loading || !archive.data
              ? Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-square" />)
              : archive.data.map((a) => <ArchiveCard key={a.date} apod={a} selected={a.date === date} onPick={setDate} />)}
          </div>
        )}
      </section>
    </div>
  );
}

function ArchiveCard({ apod, selected, onPick }: { apod: Apod; selected: boolean; onPick: (d: string) => void }) {
  const src = apod.thumbnailUrl ?? (apod.mediaType === "image" ? apod.url : undefined);
  return (
    <button
      type="button"
      onClick={() => {
        onPick(apod.date);
        window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }}
      aria-current={selected ? "date" : undefined}
      className={`flex flex-col overflow-hidden rounded-[18px] border-2 border-ink text-left shadow-[5px_5px_0_var(--color-ink)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 ${
        selected ? "bg-mustard" : "bg-white"
      }`}
    >
      <div className="aspect-square w-full overflow-hidden border-b-2 border-ink bg-ink">
        {src ? <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" /> : <RetroPlanet label="" />}
      </div>
      <div className="flex flex-col gap-1 p-4">
        <span className="font-mono text-xs">{apod.date}</span>
        <span className="line-clamp-2 text-lg font-extrabold leading-tight">{apod.title}</span>
      </div>
    </button>
  );
}
