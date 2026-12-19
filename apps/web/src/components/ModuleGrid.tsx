import { Link } from "react-router";
import { MODULES } from "../lib/modules";

export function ModuleGrid({ title = "Elige tu misión" }: { title?: string }) {
  return (
    <section aria-labelledby="mods" className="flex flex-col gap-5">
      <h2 id="mods" className="m-0 text-[44px] font-extrabold tracking-[-0.03em]">
        {title}
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[18px]">
        {MODULES.map((m) => (
          <Link
            key={m.path}
            to={m.path}
            className={`flex min-h-[220px] flex-col gap-3 rounded-[18px] border-2 border-ink p-[22px] shadow-[5px_5px_0_var(--color-ink)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 ${m.card}`}
          >
            <span className="font-mono text-[13px]">EXPLORAR · {m.n}</span>
            <span className="text-[28px] font-extrabold leading-none tracking-tight">{m.title}</span>
            <span className="flex-1 text-[15px] leading-snug">{m.desc}</span>
            <span className="font-mono text-[13px]">Explorar →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
