import { useEffect, useState } from "react";
import type { EpicImage } from "@nasa-explorer/shared";
import { fmt, formatDateTimeUtc } from "../../lib/format";
import { FavoriteButton } from "../../favorites/FavoriteButton";
import { epicFavorite } from "../../favorites/items";

/** EPIC full-disk images of one day: big circular view, thumbnail strip, rotation playback. */
export function EpicViewer({ images }: { images: EpicImage[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const img = images[index];

  useEffect(() => setIndex(0), [images]);

  useEffect(() => {
    if (!playing) return;
    const stop = () => setPlaying(false);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", stop);
    const t = window.setInterval(() => setIndex((i) => (i + 1) % images.length), 900);
    return () => {
      window.clearInterval(t);
      motion.removeEventListener("change", stop);
    };
  }, [playing, images.length]);

  if (!img) return null;

  return (
    <div className="flex flex-wrap items-center gap-12">
      <figure className="m-0 flex flex-[1_1_420px] justify-center">
        <div className="aspect-square w-full max-w-[520px] overflow-hidden rounded-full border-[3px] border-ink bg-ink shadow-retro-lg">
          <img src={img.imageUrl} alt={`La Tierra el ${formatDateTimeUtc(img.date)}, centrada en ${fmt(img.lat, 1)}°, ${fmt(img.lon, 1)}°`} className="h-full w-full scale-[1.12] object-cover" />
        </div>
      </figure>

      <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
        <dl className="m-0 grid grid-cols-2 gap-3">
          <div className="rounded-xl border-2 border-ink bg-white px-4 py-3">
            <dt className="font-mono text-[12px]">Tomada</dt>
            <dd className="m-0 mt-1 font-extrabold">{formatDateTimeUtc(img.date)}</dd>
          </div>
          <div className="rounded-xl border-2 border-ink bg-white px-4 py-3">
            <dt className="font-mono text-[12px]">Centro de la imagen</dt>
            <dd className="m-0 mt-1 font-extrabold">{fmt(Math.abs(img.lat), 1)}° {img.lat >= 0 ? "N" : "S"} · {fmt(Math.abs(img.lon), 1)}° {img.lon >= 0 ? "E" : "O"}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setPlaying((p) => !p)} className="btn-retro bg-rust text-white">
            {playing ? "❚❚ Pausar" : "▶ Ver la rotación del día"}
          </button>
          <FavoriteButton item={epicFavorite(img)} />
          <span className="font-mono text-[13px]">Foto {index + 1} de {images.length}</span>
        </div>

        <div role="group" aria-label="Fotos del día" className="flex gap-2 overflow-x-auto pb-2">
          {images.map((im, i) => (
            <button
              key={im.id}
              type="button"
              aria-pressed={i === index}
              aria-label={`Foto de las ${formatDateTimeUtc(im.date)}`}
              onClick={() => {
                setPlaying(false);
                setIndex(i);
              }}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 ${i === index ? "border-ink ring-4 ring-mustard" : "border-ink/30"}`}
            >
              <img src={im.thumbUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
        <p className="m-0 font-mono text-[12px] leading-relaxed">
          Cámara EPIC a bordo del satélite DSCOVR, a 1,5 millones de km, en el punto donde se equilibran la gravedad del Sol y la de la Tierra. Hace una foto completa del lado iluminado varias veces al día.
        </p>
      </div>
    </div>
  );
}
