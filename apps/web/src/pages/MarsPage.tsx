import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import type { Rover } from "@nasa-explorer/shared";
import { api } from "../lib/api";
import { fmt } from "../lib/format";
import { useFetch } from "../hooks/useFetch";
import { ErrorBox, Skeleton } from "../components/Status";
import { RoverPicker } from "../components/mars/RoverPicker";
import { PhotoGrid } from "../components/mars/PhotoGrid";
import { PhotoViewer } from "../components/mars/PhotoViewer";
import { usePageTitle } from "../hooks/usePageTitle";

const isRover = (v: string | null): v is Rover => v === "curiosity" || v === "perseverance";

export function MarsPage() {
  usePageTitle("Fotos desde Marte");
  const [params, setParams] = useSearchParams();
  const rover: Rover = isRover(params.get("rover")) ? (params.get("rover") as Rover) : "curiosity";
  const solParam = params.get("sol");
  const sol = solParam !== null && /^\d+$/.test(solParam) ? Number(solParam) : undefined;
  const camera = params.get("camara") ?? undefined;
  const page = Math.max(1, Number(params.get("pagina")) || 1);

  /** Changing rover, sol or camera starts again at page 1. */
  const update = (next: { rover?: Rover; sol?: number | null; camera?: string | null; page?: number }) => {
    const p = new URLSearchParams();
    const r = next.rover ?? rover;
    const s = next.sol === null ? undefined : next.sol ?? (next.rover ? undefined : sol);
    const c = next.camera === null ? undefined : next.camera ?? (next.rover || next.sol !== undefined ? undefined : camera);
    if (r !== "curiosity") p.set("rover", r);
    if (s !== undefined) p.set("sol", String(s));
    if (c) p.set("camara", c);
    if (next.page && next.page > 1) p.set("pagina", String(next.page));
    setParams(p);
  };

  const rovers = useFetch("mars:rovers", (s) => api.marsRovers(s));
  const info = rovers.data?.find((r) => r.rover === rover);
  const photos = useFetch(`mars:${rover}:${sol ?? "latest"}:${camera ?? "all"}:${page}`, (s) =>
    api.marsPhotos({ rover, sol, camera, page }, s),
  );
  const data = photos.data;
  const currentSol = data?.sol ?? sol ?? info?.latestSol;
  const latest = info?.latestSol;

  const [solDraft, setSolDraft] = useState("");
  useEffect(() => setSolDraft(currentSol !== undefined ? String(currentSol) : ""), [currentSol]);

  const [viewer, setViewer] = useState<number | null>(null);
  const totalAll = data?.cameras.reduce((n, c) => n + c.count, 0) ?? 0;
  const pages = data ? Math.max(1, Math.ceil(data.total / 50)) : 1;

  return (
    <div className="flex flex-col gap-12">
      <header className="flex flex-col gap-2">
        <p className="m-0 font-mono text-[13px]">EXPLORAR · MARTE</p>
        <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[64px]">Fotos desde Marte</h1>
        <p className="m-0 max-w-[60ch] text-[19px] leading-relaxed">
          Imágenes en bruto, tal como llegan de los rovers. Se organizan por <strong>sol</strong>, el día marciano: dura 24 h 39 min.
        </p>
      </header>

      {rovers.error ? (
        <ErrorBox message={rovers.error} onRetry={rovers.retry} />
      ) : !rovers.data ? (
        <Skeleton className="h-52 w-full" />
      ) : (
        <RoverPicker rovers={rovers.data} selected={rover} onSelect={(r) => update({ rover: r })} />
      )}

      <section aria-labelledby="gallery" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="gallery" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">
            {currentSol !== undefined ? `Sol ${fmt(currentSol)}` : "Último sol"}
            {data && <span className="ml-3 align-middle font-mono text-base font-normal">{fmt(totalAll)} fotos</span>}
          </h2>
          <form
            className="flex flex-wrap items-center gap-2 font-mono text-sm"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(solDraft);
              if (Number.isInteger(n) && n >= 0) update({ sol: latest !== undefined ? Math.min(n, latest) : n, camera: null });
            }}
          >
            <button type="button" disabled={currentSol === undefined || currentSol <= 0} onClick={() => update({ sol: (currentSol ?? 1) - 1, camera: null })} aria-label="Sol anterior" className="btn-retro min-h-11 bg-white px-4 text-base">←</button>
            <label className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white px-4 shadow-retro">
              Sol
              <input type="number" inputMode="numeric" min={0} max={latest} value={solDraft} onChange={(e) => setSolDraft(e.target.value)} className="w-20 bg-transparent outline-none" />
            </label>
            <button type="submit" className="btn-retro min-h-11 bg-mustard px-4 text-[15px] text-ink">Ir</button>
            <button type="button" disabled={latest === undefined || currentSol === undefined || currentSol >= latest} onClick={() => update({ sol: (currentSol ?? 0) + 1, camera: null })} aria-label="Sol siguiente" className="btn-retro min-h-11 bg-white px-4 text-base">→</button>
            <button type="button" disabled={sol === undefined} onClick={() => update({ sol: null, camera: null })} className="btn-retro min-h-11 bg-white px-4 text-[15px]">Último sol</button>
          </form>
        </div>

        {data && data.cameras.length > 0 && (
          <div role="group" aria-label="Filtrar por cámara" className="flex flex-wrap gap-2 font-mono text-sm">
            {[{ code: "", name: "Todas", count: totalAll }, ...[...data.cameras].sort((a, b) => b.count - a.count)].map((c) => {
              const active = (camera ?? "") === c.code;
              return (
                <button
                  key={c.code || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ camera: c.code || null })}
                  className={`min-h-11 rounded-full border-2 border-ink px-4 transition-colors ${active ? "bg-ink text-cream" : "bg-white hover:bg-ink/10"}`}
                >
                  {c.name} <span className="opacity-70">({fmt(c.count)})</span>
                </button>
              );
            })}
          </div>
        )}

        {photos.error ? (
          <ErrorBox message={photos.error} onRetry={photos.retry} />
        ) : photos.loading || !data ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-[18px]">
            {Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}
          </div>
        ) : data.photos.length === 0 ? (
          <div className="rounded-[18px] border-2 border-ink bg-white p-8 shadow-retro">
            <p className="m-0 text-xl font-extrabold">Sin fotos en el sol {fmt(data.sol)}</p>
            <p className="m-0 mt-2">El rover no envió imágenes ese día{camera ? " con esta cámara" : ""}. Prueba con otro sol.</p>
          </div>
        ) : (
          <>
            <PhotoGrid photos={data.photos} onOpen={setViewer} />
            {pages > 1 && (
              <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-3 font-mono text-sm">
                <button type="button" disabled={page <= 1} onClick={() => update({ page: page - 1 })} className="btn-retro min-h-11 bg-white px-5 text-[15px]">← Anterior</button>
                <span>Página {page} de {pages}</span>
                <button type="button" disabled={!data.hasMore} onClick={() => update({ page: page + 1 })} className="btn-retro min-h-11 bg-white px-5 text-[15px]">Siguiente →</button>
              </nav>
            )}
          </>
        )}
      </section>

      {data && <PhotoViewer photos={data.photos} index={viewer} onIndex={setViewer} />}
    </div>
  );
}
