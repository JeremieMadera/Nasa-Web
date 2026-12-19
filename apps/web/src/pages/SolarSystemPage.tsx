import { Suspense, lazy, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../lib/api";
import { useFetch } from "../hooks/useFetch";
import { ErrorBox, Skeleton } from "../components/Status";
import { SceneBoundary } from "../components/SceneBoundary";
import { RetroPlanet } from "../components/Illustrations";
import { PlanetCard } from "../components/solar/PlanetCard";
import { SizeComparison } from "../components/solar/SizeComparison";
import { DistanceScale } from "../components/solar/DistanceScale";
import { PlanetTable } from "../components/solar/PlanetTable";
import { SUN, SunCard } from "../components/solar/SunCard";
import { usePageTitle } from "../hooks/usePageTitle";

// three.js is large: load it only on this page.
const SolarScene = lazy(() => import("../components/solar/SolarScene"));

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function SolarSystemPage() {
  usePageTitle("Sistema solar");
  const { data: planets, error, loading, retry } = useFetch("planets", (s) => api.planets(s));
  const [params, setParams] = useSearchParams();
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [hovered, setHovered] = useState<string | null>(null);

  const selectedSlug = params.get("planeta") ?? "earth";
  const select = (slug: string) => setParams({ planeta: slug }, { replace: true });
  const isSun = selectedSlug === SUN.slug;
  const planet = isSun ? undefined : planets?.find((p) => p.slug === selectedSlug) ?? planets?.[2];
  const earth = planets?.find((p) => p.slug === "earth");
  const selected = isSun ? SUN : planet;
  /** name and color of the Sun or a planet, for the scene's label */
  const body = (slug: string | null) => (slug === SUN.slug ? SUN : planets?.find((p) => p.slug === slug));

  const sceneFallback = (
    <div className="grid h-full place-items-center p-8">
      <div className="aspect-square w-full max-w-[300px] overflow-hidden rounded-full border-[3px] border-cream">
        <RetroPlanet />
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-14">
      <header className="flex flex-col gap-2">
        <p className="m-0 font-mono text-[13px]">EXPLORAR · SISTEMA SOLAR</p>
        <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[64px]">Los ocho planetas</h1>
        <p className="m-0 text-[17px]">
          ¿Cuáles puedes ver hoy desde donde estás?{" "}
          <Link to="/" className="font-extrabold underline underline-offset-4">Míralo en Esta noche →</Link>
        </p>
      </header>

      {error ? (
        <ErrorBox message={error} onRetry={retry} />
      ) : loading || !planets || !selected ? (
        <>
          <Skeleton className="h-[520px] w-full" />
          <Skeleton className="h-64 w-full" />
        </>
      ) : (
        <>
          <section className="flex flex-col gap-4">
            <div className="relative h-[clamp(380px,60vh,600px)] overflow-hidden rounded-3xl border-[3px] border-ink bg-ink shadow-retro-lg">
              <SceneBoundary fallback={sceneFallback}>
                <Suspense fallback={sceneFallback}>
                  <SolarScene planets={planets} selected={selected.slug} onSelect={select} onHover={setHovered} paused={paused} />
                </Suspense>
              </SceneBoundary>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="btn-retro absolute bottom-4 right-4 min-h-11 bg-mustard px-5 text-[15px] text-ink"
              >
                {paused ? "▶ Reanudar órbitas" : "❚❚ Pausar órbitas"}
              </button>
              <p aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 m-0 flex items-center gap-2 rounded-full border-2 border-ink bg-cream px-4 py-2 font-mono text-sm text-ink">
                <span aria-hidden="true" className="h-3 w-3 rounded-full border-2 border-ink" style={{ background: (body(hovered) ?? selected).color }} />
                {hovered && hovered !== selected.slug
                  ? body(hovered)?.name
                  : `Seleccionado: ${selected.name}`}
              </p>
              <p className="pointer-events-none absolute left-4 top-4 m-0 rounded-full bg-ink/70 px-3 py-1.5 font-mono text-[12px] text-cream">
                Arrastra para girar · rueda para acercar · órbitas y tamaños no a escala
              </p>
            </div>

            {/* One short announcement per selection; the card itself is not a live region. */}
            <p role="status" className="sr-only">Seleccionado: {selected.name}</p>

            <div role="group" aria-label="Elegir el Sol o un planeta" className="flex flex-wrap gap-2 font-mono text-sm">
              {[SUN, ...planets].map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  aria-pressed={p.slug === selected.slug}
                  onClick={() => select(p.slug)}
                  className={`flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-4 transition-colors ${
                    p.slug === selected.slug ? "bg-ink text-cream" : "bg-white hover:bg-ink/10"
                  }`}
                >
                  <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border-2 border-ink" style={{ background: p.color }} />
                  {p.name}
                </button>
              ))}
            </div>
          </section>

          {planet ? <PlanetCard planet={planet} earth={earth} /> : <SunCard />}

          <section className="flex flex-col gap-5">
            <h2 id="sizes" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">Tamaños comparados</h2>
            <SizeComparison planets={planets} selected={selected.slug} onSelect={select} />
          </section>

          <section className="flex flex-col gap-5">
            <h2 id="distances" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">Distancias al Sol</h2>
            <DistanceScale planets={planets} selected={selected.slug} onSelect={select} />
          </section>

          <PlanetTable planets={planets} />
        </>
      )}
    </div>
  );
}
