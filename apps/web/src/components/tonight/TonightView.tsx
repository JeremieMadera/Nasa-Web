import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { api } from "../../lib/api";
import { useFetch } from "../../hooks/useFetch";
import { VERDICTS, formatNight } from "../../lib/sky";
import { formatLong } from "../../lib/dates";
import { Skeleton } from "../Status";
import { LocationPicker } from "./LocationPicker";
import { SavedPlaces } from "./SavedPlaces";
import { CloudChart } from "./CloudChart";
import { WhatToSee } from "./WhatToSee";
import { NightStrip } from "./NightStrip";
import { browserTimeZone, useChosenPlace, type ChosenPlace } from "./place";

const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

const h2 = "m-0 text-[36px] font-extrabold tracking-[-0.03em] md:text-[44px]";

interface ResultsProps {
  place: ChosenPlace;
  date: string | null;
  setDate: (d: string | null) => void;
  /** bumped when the user picks a place: focus moves to the answer once it arrives */
  focusToken: number;
}

function Results({ place, date, setDate, focusToken }: ResultsProps) {
  const key = `tonight:${place.lat}:${place.lon}:${date ?? "now"}`;
  const { data, error, loading, retry } = useFetch(key, (signal) =>
    api.tonight({ lat: place.lat, lon: place.lon, date: date ?? undefined, tz: place.timeZone ?? browserTimeZone() }, signal),
  );

  const heading = useRef<HTMLHeadingElement>(null);
  const focused = useRef(0);
  useEffect(() => {
    if (data && focusToken > focused.current) {
      focused.current = focusToken;
      heading.current?.focus();
    }
  }, [data, focusToken]);

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-start gap-4 rounded-2xl border-2 border-ink bg-white p-6 shadow-retro">
        <p className="m-0 text-xl font-extrabold">No pudimos calcular el cielo de esta noche</p>
        <p className="m-0 font-mono text-sm">{error}</p>
        <button type="button" onClick={retry} className="btn-retro bg-mustard text-ink">Reintentar</button>
      </div>
    );
  }
  if (loading || !data) {
    return (
      <div aria-busy="true" aria-label="Calculando el cielo" className="flex flex-col gap-6">
        <Skeleton className="h-24 w-full max-w-3xl" />
        <Skeleton className="h-60 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const tonight = data.nights[0];
  const v = VERDICTS[tonight.verdict];
  const otherZone = data.location.timeZone !== browserTimeZone();
  const best = data.nights.find((n) => n.verdict === "great") ?? data.nights.find((n) => n.verdict === "good");

  return (
    <div className="flex flex-col gap-14">
      <section aria-labelledby="verdict" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <p className={`m-0 flex items-center gap-2 rounded-full border-2 border-ink px-4 py-1.5 text-lg font-extrabold ${v.tone}`}>
            <span aria-hidden="true">{v.symbol}</span> {v.label}
          </p>
          <p className="m-0 font-mono text-[13px] first-letter:uppercase">
            Noche del {formatLong(data.sky.date)}
            {otherZone ? ` · horas de ${data.location.timeZone.replace(/_/g, " ")}` : ""}
          </p>
        </div>
        <h1 id="verdict" ref={heading} tabIndex={-1} className="m-0 max-w-[22ch] text-5xl font-extrabold leading-[0.95] tracking-[-0.035em] md:text-[72px]">
          {data.headline}
        </h1>
        {!data.sources.weather && (
          <p className="m-0 font-mono text-[13px]">El servicio del clima no respondió: mostramos el cielo sin la nubosidad.</p>
        )}
        <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
          <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white px-4 shadow-retro">
            Otra fecha
            <input type="date" value={data.sky.date} onChange={(e) => isDate(e.target.value) && setDate(e.target.value)} className="bg-transparent outline-none" />
          </label>
          {date && (
            <button type="button" onClick={() => setDate(null)} className="btn-retro min-h-11 bg-mustard px-4 text-[15px] text-ink">
              Esta noche
            </button>
          )}
        </div>
      </section>

      <section aria-labelledby="clouds" className="flex flex-col gap-5">
        <h2 id="clouds" className={h2}>Nubes hora a hora</h2>
        <CloudChart tonight={data} />
      </section>

      <section aria-labelledby="see" className="flex flex-col gap-5">
        <h2 id="see" className={h2}>Qué mirar</h2>
        <WhatToSee tonight={data} />
      </section>

      <section aria-labelledby="next" className="flex flex-col gap-5">
        <h2 id="next" className={h2}>Los próximos días</h2>
        <p className="m-0 max-w-[62ch] leading-relaxed">
          Elige una noche para verla en detalle.{" "}
          {best ? `La mejor: el ${formatNight(best.date)}.` : "Ninguna se ve despejada por ahora; el pronóstico cambia, vuelve a mirar mañana."}
        </p>
        <NightStrip nights={data.nights} selected={data.sky.date} onSelect={(d) => setDate(d)} />
      </section>
    </div>
  );
}

/** "What can I see in the sky tonight from here?" — the app's main view. */
export function TonightView() {
  const [place, storeChoice] = useChosenPlace();
  const [focusToken, setFocusToken] = useState(0);
  const setPlace = (p: ChosenPlace) => {
    storeChoice(p);
    setFocusToken((t) => t + 1);
  };
  const [params, setParams] = useSearchParams();
  const date = isDate(params.get("fecha")) ? params.get("fecha") : null;
  const setDate = (d: string | null) => setParams(d ? { fecha: d } : {});

  return (
    <div className="flex flex-col gap-8">
      <p className="m-0 self-start rounded-full border-2 border-ink px-3.5 py-1.5 font-mono text-[13px]">ESTA NOCHE</p>
      {!place && (
        <div className="flex flex-col gap-4">
          <h1 className="m-0 max-w-[16ch] text-5xl font-extrabold leading-[0.95] tracking-[-0.035em] md:text-[80px]">
            ¿Qué se ve en el cielo esta noche?
          </h1>
          <p className="m-0 max-w-[58ch] text-[19px] leading-relaxed">
            Dinos desde dónde miras y te decimos qué planetas, qué Luna y qué pasos de la Estación Espacial vas a poder ver, y a qué hora el cielo
            estará más despejado.
          </p>
        </div>
      )}
      <LocationPicker key={place ? `${place.lat},${place.lon}` : "none"} place={place} onChange={setPlace} />
      <SavedPlaces place={place} onPick={setPlace} />
      {place && <Results place={place} date={date} setDate={setDate} focusToken={focusToken} />}
    </div>
  );
}
