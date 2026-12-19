import type { NightOutlook } from "@nasa-explorer/shared";
import { MOON_PHASE_NAMES, VERDICTS, formatNight } from "../../lib/sky";

interface Props {
  nights: NightOutlook[];
  selected: string;
  onSelect: (date: string) => void;
}

/** The selected night and the next six, each a button that opens that night. */
export function NightStrip({ nights, selected, onSelect }: Props) {
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 p-0">
      {nights.map((n) => {
        const v = VERDICTS[n.verdict];
        const isSelected = n.date === selected;
        return (
          <li key={n.date}>
            <button
              type="button"
              onClick={() => onSelect(n.date)}
              aria-pressed={isSelected}
              className={`flex h-full min-h-[150px] w-full flex-col items-start gap-1.5 rounded-[18px] border-2 border-ink p-4 text-left transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 ${v.tone} ${
                isSelected ? "shadow-[5px_5px_0_var(--color-orange)] outline-2 outline-ink" : "shadow-[5px_5px_0_var(--color-ink)]"
              }`}
            >
              <span className="font-mono text-[12px] first-letter:uppercase">{formatNight(n.date)}</span>
              <span className="flex items-center gap-1.5 text-[20px] font-extrabold leading-tight">
                <span aria-hidden="true">{v.symbol}</span> {v.label}
              </span>
              <span className="font-mono text-[12px]">{n.cloudCover === null ? "Nubes: sin dato" : `Nubes: ${n.cloudCover}%`}</span>
              <span className="font-mono text-[12px]">{MOON_PHASE_NAMES[n.moonPhase]}</span>
              {n.issPasses > 0 && <span className="font-mono text-[12px]">ISS: {n.issPasses} {n.issPasses === 1 ? "paso" : "pasos"}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
