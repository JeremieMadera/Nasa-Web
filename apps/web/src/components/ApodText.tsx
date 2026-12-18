import { useState } from "react";
import type { Apod } from "@nasa-explorer/shared";

/** Explanation clamped to a few lines, with "Leer más". */
export function ApodText({ apod, clamp = true }: { apod: Apod; clamp?: boolean }) {
  const [open, setOpen] = useState(!clamp);
  return (
    <div className="flex flex-col items-start gap-2">
      <p className={`m-0 max-w-[60ch] text-[19px] leading-relaxed ${open ? "" : "line-clamp-4"}`}>{apod.explanation}</p>
      {clamp && (
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="min-h-11 font-mono text-sm underline">
          {open ? "Leer menos" : "Leer más"}
        </button>
      )}
      {apod.copyright && <p className="m-0 font-mono text-[13px]">© {apod.copyright}</p>}
    </div>
  );
}
