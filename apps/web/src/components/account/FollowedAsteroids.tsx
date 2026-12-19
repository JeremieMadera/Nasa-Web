import { useState } from "react";
import { Link } from "react-router";
import { useFavorites } from "../../favorites/FavoritesProvider";
import { HazardMark } from "../neo/HazardMark";
import { Skeleton } from "../Status";

/** "Asteroides que sigues": the ASTEROID favorites, as a list (they have no pictures). */
export function FollowedAsteroids() {
  const { items, remove } = useFavorites();
  const [failed, setFailed] = useState<string | null>(null);
  if (!items) return <Skeleton className="h-24 w-full" />;
  const followed = items.filter((f) => f.type === "ASTEROID");

  if (followed.length === 0) {
    return (
      <p className="m-0 max-w-[60ch]">
        No sigues ningún asteroide. En <Link to="/asteroides" className="underline underline-offset-4">Lo que pasa cerca</Link> pulsa{" "}
        <strong>☆ Seguir</strong> en los que te interesen.
      </p>
    );
  }

  return (
    <ul className="m-0 flex list-none flex-col divide-y divide-ink/15 rounded-[18px] border-2 border-ink bg-white p-0 shadow-[5px_5px_0_var(--color-ink)]">
      {followed.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3">
          <HazardMark hazardous={!!f.subtitle?.startsWith("Potencialmente")} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Link to={f.href} className="font-extrabold hover:underline">{f.title}</Link>
            {f.subtitle && <span className="font-mono text-[12px]">{f.subtitle}</span>}
          </div>
          <button
            type="button"
            onClick={() => {
              setFailed(null);
              remove(f.type, f.externalId).catch(() => setFailed(f.id));
            }}
            aria-label={`Dejar de seguir «${f.title}»`}
            className="min-h-11 font-mono text-[13px] underline"
          >
            Dejar de seguir
          </button>
          {failed === f.id && <span role="alert" className="w-full font-mono text-[12px]">No se pudo quitar.</span>}
        </li>
      ))}
    </ul>
  );
}
