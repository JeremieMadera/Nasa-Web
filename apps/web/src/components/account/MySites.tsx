import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { ObservingSite } from "@nasa-explorer/shared";
import { fmt } from "../../lib/format";
import { ErrorBox, Skeleton } from "../Status";
import { storePlace } from "../tonight/place";
import { useSites } from "../tonight/useSites";

const card = "flex flex-col gap-2 rounded-[18px] border-2 border-ink bg-white p-5 shadow-[5px_5px_0_var(--color-ink)]";

const coords = (s: ObservingSite) =>
  `${fmt(Math.abs(s.lat), 2)}° ${s.lat < 0 ? "S" : "N"} · ${fmt(Math.abs(s.lon), 2)}° ${s.lon < 0 ? "O" : "E"}`;

/** "Mis lugares de observación" on the account page. */
export function MySites() {
  const { items, error, remove, reload } = useSites();
  const navigate = useNavigate();
  const [failed, setFailed] = useState<string | null>(null);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!items) return <Skeleton className="h-32 w-full" />;
  if (items.length === 0) {
    return (
      <div className={card}>
        <p className="m-0 text-xl font-extrabold">Aún no guardas ningún lugar</p>
        <p className="m-0 max-w-[60ch]">
          En <Link to="/" className="underline underline-offset-4">Esta noche</Link>, elige un lugar y pulsa <strong>☆ Guardar este lugar</strong>: tu casa, la casa de
          campo, un mirador. Luego cambias entre ellos con un toque.
        </p>
      </div>
    );
  }

  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[18px] p-0">
      {items.map((s) => (
        <li key={s.id} className={card}>
          <h3 className="m-0 text-[22px] font-extrabold leading-tight">{s.name}</h3>
          <p className="m-0 font-mono text-[12px]">{coords(s)}</p>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                storePlace({ name: s.name, lat: s.lat, lon: s.lon, timeZone: s.timeZone });
                navigate("/");
              }}
              className="btn-retro min-h-11 bg-mustard px-4 text-[15px] text-ink"
            >
              Ver esta noche
            </button>
            <button
              type="button"
              onClick={() => {
                setFailed(null);
                remove(s.id).catch(() => setFailed(s.id));
              }}
              aria-label={`Quitar «${s.name}» de tus lugares`}
              className="min-h-11 font-mono text-[13px] underline"
            >
              Quitar
            </button>
          </div>
          {failed === s.id && <span role="alert" className="font-mono text-[12px]">No se pudo quitar.</span>}
        </li>
      ))}
    </ul>
  );
}
