import type { MarsPhoto } from "@nasa-explorer/shared";
import { formatDateTimeUtc } from "../../lib/format";

export function PhotoGrid({ photos, onOpen }: { photos: MarsPhoto[]; onOpen: (i: number) => void }) {
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-[18px] p-0">
      {photos.map((p, i) => (
        <li key={p.id}>
          <button
            type="button"
            onClick={() => onOpen(i)}
            className="flex w-full flex-col overflow-hidden rounded-[18px] border-2 border-ink bg-white text-left shadow-[5px_5px_0_var(--color-ink)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          >
            <span className="block aspect-square w-full overflow-hidden border-b-2 border-ink bg-ink">
              <img src={p.imgSrc} alt={`Sol ${p.sol}, ${p.cameraName}`} loading="lazy" className="h-full w-full object-cover" />
            </span>
            <span className="flex flex-col gap-1 p-3.5">
              <span className="text-[15px] font-extrabold leading-tight">{p.cameraName}</span>
              <span className="font-mono text-[12px]">{formatDateTimeUtc(p.takenAt)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
