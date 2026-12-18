import type { Apod } from "@nasa-explorer/shared";
import { RetroPlanet } from "./Illustrations";

interface Props {
  apod?: Apod;
  /** "circle" = poster look of the home page; "frame" shows the whole picture. */
  shape: "circle" | "frame";
}

export function ApodMedia({ apod, shape }: Props) {
  const shell =
    shape === "circle"
      ? "aspect-square w-full max-w-[560px] overflow-hidden rounded-full border-[3px] border-ink bg-ink shadow-retro-lg"
      : "w-full overflow-hidden rounded-3xl border-[3px] border-ink bg-ink shadow-retro-lg";
  const fit = shape === "circle" ? "h-full w-full object-cover" : "max-h-[75vh] w-full object-contain";

  const src = apod?.mediaType === "image" ? apod.url : apod?.thumbnailUrl;

  return (
    <figure className={`m-0 ${shell}`}>
      {apod && src ? (
        <a href={apod.mediaType === "video" ? apod.url : apod.hdUrl ?? apod.url} target="_blank" rel="noreferrer" className="relative block h-full">
          <img src={src} alt={apod.alt ?? apod.title} className={fit} />
          {apod.mediaType === "video" && (
            <span className="absolute inset-0 grid place-items-center">
              <span className="rounded-full border-2 border-ink bg-mustard px-5 py-2 font-mono text-sm shadow-retro">▶ Ver vídeo</span>
            </span>
          )}
        </a>
      ) : apod?.mediaType === "video" ? (
        // A video with no preview image (e.g. Vimeo): still let people open it.
        <a href={apod.url} target="_blank" rel="noreferrer" className={`relative block ${shape === "frame" ? "aspect-video" : "h-full"}`}>
          <RetroPlanet label="" />
          <span className="absolute inset-0 grid place-items-center">
            <span className="rounded-full border-2 border-ink bg-mustard px-5 py-2 font-mono text-sm text-ink shadow-retro">▶ Ver vídeo</span>
          </span>
        </a>
      ) : (
        <div className={shape === "frame" ? "aspect-video" : "h-full"}>
          <RetroPlanet />
        </div>
      )}
    </figure>
  );
}
