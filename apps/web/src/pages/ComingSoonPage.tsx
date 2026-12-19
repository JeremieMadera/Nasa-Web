import { Link } from "react-router";
import type { ModuleInfo } from "../lib/modules";
import { RetroPlanet } from "../components/Illustrations";
import { usePageTitle } from "../hooks/usePageTitle";

export function ComingSoonPage({ module }: { module: ModuleInfo }) {
  usePageTitle(module.title);
  return (
    <section className="flex flex-wrap items-center gap-12 py-8">
      <div className="flex flex-[1_1_420px] flex-col items-start gap-5">
        <p className="m-0 font-mono text-[13px]">{module.n} · PRÓXIMAMENTE</p>
        <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[72px]">{module.title}</h1>
        <p className="m-0 max-w-[48ch] text-[19px] leading-relaxed">{module.desc} Este explorador llega en la siguiente fase del proyecto.</p>
        <Link to="/" className="btn-retro bg-mustard text-ink">← Volver al inicio</Link>
      </div>
      <div className="aspect-square w-full max-w-[380px] flex-[0_1_380px] overflow-hidden rounded-full border-[3px] border-ink shadow-retro-lg">
        <RetroPlanet />
      </div>
    </section>
  );
}

export function NotFoundPage() {
  usePageTitle("Página no encontrada");
  return (
    <section className="flex flex-col items-start gap-5 py-16">
      <p className="m-0 font-mono text-[13px]">ERROR 404</p>
      <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[72px]">Perdidos en el espacio</h1>
      <p className="m-0 text-[19px]">Esta página no existe.</p>
      <Link to="/" className="btn-retro bg-mustard text-ink">← Volver al inicio</Link>
    </section>
  );
}
