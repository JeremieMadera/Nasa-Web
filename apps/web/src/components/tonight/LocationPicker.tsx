import { useId, useState, type FormEvent } from "react";
import type { Place } from "@nasa-explorer/shared";
import { api } from "../../lib/api";
import type { ChosenPlace } from "./place";

interface Props {
  place: ChosenPlace | null;
  onChange: (p: ChosenPlace) => void;
}

const GEO_ERRORS: Record<number, string> = {
  1: "No diste permiso para usar tu ubicación. Puedes buscar tu ciudad.",
  2: "No pudimos saber dónde estás. Prueba buscando tu ciudad.",
  3: "Tu ubicación tardó demasiado. Prueba otra vez o busca tu ciudad.",
};

/** "Use my location" or search a city; collapses to one line once a place is chosen. */
export function LocationPicker({ place, onChange }: Props) {
  const [open, setOpen] = useState(place === null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const inputId = useId();

  const pick = (p: ChosenPlace) => {
    onChange(p);
    setOpen(false);
    setResults(null);
    setQuery("");
    setStatus("");
  };

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setStatus("Tu navegador no puede compartir la ubicación. Busca tu ciudad.");
      return;
    }
    setBusy(true);
    setStatus("Buscando tu ubicación…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        pick({ name: "Tu ubicación", lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      (err) => {
        setBusy(false);
        setStatus(GEO_ERRORS[err.code] ?? GEO_ERRORS[2]);
      },
      { timeout: 10_000, maximumAge: 60 * 60_000 },
    );
  };

  const search = async (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2) {
      setStatus("Escribe al menos dos letras.");
      return;
    }
    setBusy(true);
    setStatus("Buscando…");
    try {
      const found = await api.places(q);
      setResults(found);
      setStatus(found.length ? `${found.length} ${found.length === 1 ? "resultado" : "resultados"}` : "No encontramos ese lugar. Prueba con otro nombre.");
    } catch {
      setResults(null);
      setStatus("No pudimos buscar ahora. Inténtalo de nuevo en un momento.");
    } finally {
      setBusy(false);
    }
  };

  if (!open && place) {
    return (
      <div className="flex flex-wrap items-center gap-3 font-mono text-sm">
        <span>
          Cielo de <strong className="font-display text-base font-extrabold">{place.name}</strong>
        </span>
        <button type="button" onClick={() => setOpen(true)} className="min-h-11 underline underline-offset-4">
          Cambiar lugar
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-[18px] border-2 border-ink bg-white p-5 shadow-[5px_5px_0_var(--color-ink)]">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={locate} disabled={busy} className="btn-retro bg-mustard text-ink">
          <span aria-hidden="true">◎</span> Usar mi ubicación
        </button>
        {place && (
          <button type="button" onClick={() => setOpen(false)} className="min-h-11 font-mono text-sm underline underline-offset-4">
            Seguir con {place.name}
          </button>
        )}
      </div>

      <form role="search" onSubmit={search} className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1.5">
          <label htmlFor={inputId} className="font-mono text-[13px]">
            O busca una ciudad
          </label>
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej.: Valparaíso"
            autoComplete="off"
            className="min-h-[52px] rounded-full border-2 border-ink bg-cream px-5 text-[17px]"
          />
        </div>
        <button type="submit" disabled={busy} className="btn-retro bg-ink text-cream">
          Buscar
        </button>
      </form>

      <p role="status" className="m-0 min-h-5 font-mono text-[13px]">
        {status}
      </p>

      {results && results.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {results.map((r) => (
            <li key={`${r.lat},${r.lon}`}>
              <button
                type="button"
                onClick={() => pick({ name: r.name, lat: r.lat, lon: r.lon, timeZone: r.timeZone })}
                className="flex min-h-11 w-full flex-col items-start rounded-xl border-2 border-ink px-4 py-2 text-left hover:bg-ink/10"
              >
                <span className="font-extrabold">{r.name}</span>
                <span className="font-mono text-[12px]">{[r.region, r.country].filter(Boolean).join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
