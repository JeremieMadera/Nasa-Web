import type { Rover, RoverInfo } from "@nasa-explorer/shared";
import { fmt, formatDate } from "../../lib/format";

const CARD: Record<Rover, string> = {
  curiosity: "bg-rust text-white",
  perseverance: "bg-teal text-white",
};

export function RoverPicker({ rovers, selected, onSelect }: { rovers: RoverInfo[]; selected: Rover; onSelect: (r: Rover) => void }) {
  return (
    <div role="radiogroup" aria-label="Elegir rover" className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-[18px]">
      {rovers.map((r) => {
        const active = r.rover === selected;
        return (
          <button
            key={r.rover}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(r.rover)}
            className={`flex flex-col gap-3 rounded-[18px] border-2 border-ink p-[22px] text-left transition-transform ${
              active ? `${CARD[r.rover]} shadow-[5px_5px_0_var(--color-ink)]` : "bg-white text-ink opacity-80 hover:opacity-100"
            }`}
          >
            <span className="flex items-center justify-between font-mono text-[13px]">
              {r.landingSite}
              {active && <span className="rounded-full border-2 border-current px-2.5 py-0.5">Seleccionado</span>}
            </span>
            <span className="text-[36px] font-extrabold leading-none tracking-tight">{r.name}</span>
            <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[13px]">
              <div><dt className="opacity-80">Aterrizaje</dt><dd className="m-0 font-display text-[15px] font-extrabold">{formatDate(r.landingDate)}</dd></div>
              <div><dt className="opacity-80">Último sol</dt><dd className="m-0 font-display text-[15px] font-extrabold">{fmt(r.latestSol)}</dd></div>
              <div className="col-span-2"><dt className="opacity-80">Imágenes publicadas</dt><dd className="m-0 font-display text-[15px] font-extrabold">{fmt(r.totalImages)}</dd></div>
            </dl>
          </button>
        );
      })}
    </div>
  );
}
