import { useEffect, useRef } from "react";
import type { MarsPhoto } from "@nasa-explorer/shared";
import { formatDateTimeUtc } from "../../lib/format";
import { FavoriteButton } from "../../favorites/FavoriteButton";
import { marsFavorite } from "../../favorites/items";

interface Props {
  photos: MarsPhoto[];
  index: number | null;
  onIndex: (i: number | null) => void;
}

/** Full-size photo in a native <dialog>: Esc closes, arrow keys move between photos. */
export function PhotoViewer({ photos, index, onIndex }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const photo = index !== null ? photos[index] : undefined;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (photo && !d.open) d.showModal();
    if (!photo && d.open) d.close();
  }, [photo]);

  const go = (step: number) => {
    if (index === null) return;
    const next = index + step;
    if (next >= 0 && next < photos.length) onIndex(next);
  };

  return (
    <dialog
      ref={ref}
      onClose={() => onIndex(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-label={photo ? `Foto de ${photo.cameraName}, sol ${photo.sol}` : "Foto"}
      className="m-auto max-h-[94vh] w-[min(1100px,94vw)] overflow-hidden rounded-3xl border-[3px] border-ink bg-ink p-0 text-cream backdrop:bg-ink/80"
    >
      {photo && (
        <div className="flex max-h-[94vh] flex-col">
          <div className="flex min-h-[40vh] flex-1 items-center justify-center bg-black">
            <img src={photo.fullSrc} alt={`Sol ${photo.sol}, ${photo.cameraName}`} className="max-h-[72vh] w-auto max-w-full object-contain" />
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t-2 border-cream/20 p-4">
            <div className="mr-auto flex flex-col gap-0.5">
              <span className="text-lg font-extrabold">{photo.cameraName}</span>
              <span className="font-mono text-[13px]">Sol {photo.sol} · {formatDateTimeUtc(photo.takenAt)}</span>
            </div>
            <span className="font-mono text-[13px]">{(index ?? 0) + 1} / {photos.length}</span>
            <FavoriteButton item={marsFavorite(photo)} variant="on-dark" />
            <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Foto anterior" className="btn-retro min-h-11 bg-cream px-4 text-ink">←</button>
            <button type="button" onClick={() => go(1)} disabled={index === photos.length - 1} aria-label="Foto siguiente" className="btn-retro min-h-11 bg-cream px-4 text-ink">→</button>
            <a href={photo.fullSrc} target="_blank" rel="noreferrer" className="btn-retro min-h-11 bg-mustard px-4 text-[15px] text-ink">Original ↗</a>
            <button type="button" onClick={() => ref.current?.close()} className="btn-retro min-h-11 bg-white px-4 text-[15px] text-ink">Cerrar</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
