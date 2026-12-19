import { useState } from "react";
import { Link } from "react-router";
import { FAVORITE_TYPES, type Favorite, type FavoriteType } from "@nasa-explorer/shared";
import { useFavorites } from "./FavoritesProvider";
import { TYPE_LABEL } from "./items";
import { MODULES } from "../lib/modules";
import { ErrorBox, Skeleton } from "../components/Status";
import { RetroPlanet } from "../components/Illustrations";

/** `exclude` leaves out types shown elsewhere (followed asteroids have their own section). */
export function FavoritesList({ exclude = [] }: { exclude?: FavoriteType[] }) {
  const { items: all, error, reload } = useFavorites();
  const items = all?.filter((f) => !exclude.includes(f.type));
  const [filter, setFilter] = useState<FavoriteType | null>(null);

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!items) {
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[18px]">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-72" />)}
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="flex flex-col gap-4 rounded-[18px] border-2 border-ink bg-white p-8 shadow-[5px_5px_0_var(--color-ink)]">
        <p className="m-0 text-2xl font-extrabold">Todavía no has guardado nada</p>
        <p className="m-0 max-w-[60ch]">Busca el botón <strong>☆ Guardar</strong> en cualquier sección y lo encontrarás aquí.</p>
        <div className="flex flex-wrap gap-2">
          {MODULES.map((m) => (
            <Link key={m.path} to={m.path} className="btn-retro min-h-11 bg-cream px-4 text-[15px]">{m.title}</Link>
          ))}
        </div>
      </div>
    );
  }

  const counts = new Map<FavoriteType, number>();
  for (const f of items) counts.set(f.type, (counts.get(f.type) ?? 0) + 1);
  const visible = filter ? items.filter((f) => f.type === filter) : items;
  const chip = (active: boolean) => `min-h-11 rounded-full border-2 border-ink px-4 ${active ? "bg-ink text-cream" : "bg-white hover:bg-ink/10"}`;

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="Filtrar favoritos" className="flex flex-wrap gap-2 font-mono text-sm">
        <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)} className={chip(!filter)}>Todos ({items.length})</button>
        {FAVORITE_TYPES.filter((t) => counts.get(t)).map((t) => (
          <button key={t} type="button" aria-pressed={filter === t} onClick={() => setFilter(filter === t ? null : t)} className={chip(filter === t)}>
            {TYPE_LABEL[t]} ({counts.get(t)})
          </button>
        ))}
      </div>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-[18px] p-0">
        {visible.map((f) => <FavoriteCard key={f.id} fav={f} />)}
      </ul>
    </div>
  );
}

function FavoriteCard({ fav }: { fav: Favorite }) {
  const { remove } = useFavorites();
  const [failed, setFailed] = useState(false);
  return (
    <li className="flex flex-col overflow-hidden rounded-[18px] border-2 border-ink bg-white shadow-[5px_5px_0_var(--color-ink)]">
      {/* The picture repeats the title link below: hidden from screen readers and skipped by Tab. */}
      <Link to={fav.href} aria-hidden="true" tabIndex={-1} className="block aspect-[4/3] overflow-hidden border-b-2 border-ink bg-ink">
        {fav.imageUrl ? (
          <img src={fav.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center p-6"><RetroPlanet label="" /></span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="font-mono text-[12px]">{TYPE_LABEL[fav.type]}</span>
        <Link to={fav.href} className="text-lg font-extrabold leading-tight hover:underline">{fav.title}</Link>
        {fav.subtitle && <span className="font-mono text-[12px] leading-snug">{fav.subtitle}</span>}
        <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              remove(fav.type, fav.externalId).catch(() => setFailed(true));
            }}
            className="min-h-9 font-mono text-[13px] underline"
            aria-label={`Quitar «${fav.title}» de favoritos`}
          >
            Quitar
          </button>
          {failed && <span role="alert" className="font-mono text-[12px]">No se pudo quitar.</span>}
        </div>
      </div>
    </li>
  );
}
