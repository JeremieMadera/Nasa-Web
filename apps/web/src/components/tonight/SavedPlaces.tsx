import { useId, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { ApiRequestError } from "../../lib/api";
import type { ChosenPlace } from "./place";
import { samePlace, useSites } from "./useSites";

interface Props {
  place: ChosenPlace | null;
  onPick: (p: ChosenPlace) => void;
}

/** "Mis lugares": switch between saved places in one tap, and save the current one. */
export function SavedPlaces({ place, onPick }: Props) {
  const { signedIn, items, error, add } = useSites();
  const location = useLocation();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const inputId = useId();

  if (!signedIn) {
    return (
      <p className="m-0 font-mono text-[13px]">
        <Link to={`/entrar?next=${encodeURIComponent(location.pathname + location.search)}`} className="underline underline-offset-4">
          Entra
        </Link>{" "}
        para guardar tus lugares de observación y cambiar entre ellos con un toque.
      </p>
    );
  }
  if (error) return <p className="m-0 font-mono text-[13px]">{error}</p>;
  if (!items) return null;

  const current = place ? items.find((s) => samePlace(s, place)) : undefined;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!place) return;
    setStatus("");
    try {
      const saved = await add({ name: name.trim() || place.name, lat: place.lat, lon: place.lon, timeZone: place.timeZone });
      setNaming(false);
      onPick({ name: saved.name, lat: saved.lat, lon: saved.lon, timeZone: saved.timeZone });
      setStatus(`«${saved.name}» guardado en tus lugares.`);
    } catch (err) {
      setStatus(err instanceof ApiRequestError && err.status === 409 ? "Ya tienes 20 lugares: quita alguno desde tu cuenta." : "No se pudo guardar. Prueba otra vez.");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {items.length > 0 && (
        <nav aria-label="Mis lugares" className="flex flex-wrap items-center gap-2 font-mono text-sm">
          <span className="text-[13px]">Mis lugares:</span>
          {items.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === current?.id}
              onClick={() => onPick({ name: s.name, lat: s.lat, lon: s.lon, timeZone: s.timeZone })}
              className={`min-h-11 rounded-full border-2 border-ink px-4 ${s.id === current?.id ? "bg-ink text-cream" : "bg-white hover:bg-ink/10"}`}
            >
              {s.name}
            </button>
          ))}
        </nav>
      )}

      {place && !current && !naming && (
        <button
          type="button"
          onClick={() => {
            setName(place.name === "Tu ubicación" ? "" : place.name);
            setNaming(true);
          }}
          className="self-start min-h-11 font-mono text-sm underline underline-offset-4"
        >
          ☆ Guardar este lugar
        </button>
      )}

      {naming && (
        <form onSubmit={save} className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={inputId} className="font-mono text-[13px]">Nombre del lugar</label>
            <input
              id={inputId}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="Ej.: Casa, Cerro San Cristóbal"
              className="min-h-11 rounded-full border-2 border-ink bg-white px-4"
            />
          </div>
          <button type="submit" className="btn-retro min-h-11 bg-mustard px-4 text-[15px] text-ink">Guardar</button>
          <button type="button" onClick={() => setNaming(false)} className="min-h-11 font-mono text-sm underline underline-offset-4">Cancelar</button>
        </form>
      )}

      <p role="status" className="m-0 font-mono text-[13px] empty:hidden">{status}</p>
    </div>
  );
}
