import type { ReactNode } from "react";
import { Link } from "react-router";
import type { IssPass, PlanetVisibility, Tonight } from "@nasa-explorer/shared";
import { MOON_INTERFERENCE, MOON_PHASE_NAMES, altitudeWords, brightnessWords, compass, formatNight, formatTime } from "../../lib/sky";

const card = "flex flex-col gap-2 rounded-[18px] border-2 border-ink p-5 shadow-[5px_5px_0_var(--color-ink)]";

/** A little compass rose pointing where to look. Decorative: the text always says the direction. */
function Arrow({ azimuth }: { azimuth: number }) {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" className="shrink-0">
      <circle cx="22" cy="22" r="20" className="fill-cream stroke-ink" strokeWidth="2" />
      <text x="22" y="10" textAnchor="middle" className="fill-ink font-mono text-[8px]">N</text>
      <g transform={`rotate(${azimuth} 22 22)`}>
        <path d="M22 9 L27 25 L22 21 L17 25 Z" className="fill-rust stroke-ink" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/**
 * Where and when to look, worded by how the planet moves that night: one still rising at dawn is
 * highest just before it gets light, one setting after dusk is best as soon as it is dark.
 */
export function whereToLook(p: PlanetVisibility, tz: string): ReactNode {
  const best = p.best!;
  const dir = <strong>{compass(best.azimuth)}</strong>;
  const height = `${altitudeWords(best.altitude)} (${Math.round(best.altitude)}°)`;
  const at = formatTime(best.at, tz);
  if (best.at === p.to && p.from !== p.to) {
    return <>Sube durante la madrugada: búscalo hacia el {dir} justo antes de que aclare, cuando está {height}, hacia las {at}.</>;
  }
  if (best.at === p.from && p.from !== p.to) {
    return <>Se va poniendo: búscalo apenas oscurezca, hacia el {dir}, {height} a las {at}.</>;
  }
  return <>Mira hacia el {dir}, {height} hacia las {at}.</>;
}

function PlanetCard({ p, tz }: { p: PlanetVisibility; tz: string }) {
  const best = p.best!;
  return (
    <li className={`${card} bg-white`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="m-0 text-[26px] font-extrabold leading-none tracking-tight">{p.name}</h3>
          <p className="m-0 mt-1 font-mono text-[13px]">
            de {formatTime(p.from!, tz)} a {formatTime(p.to!, tz)}
          </p>
        </div>
        <Arrow azimuth={best.azimuth} />
      </div>
      <p className="m-0 leading-snug">{whereToLook(p, tz)}</p>
      <p className="m-0 font-mono text-[12px]">Brillo: {brightnessWords(p.magnitude)}</p>
      <Link to={`/sistema-solar?planeta=${p.slug}`} className="mt-auto self-start font-mono text-[13px] underline underline-offset-4">
        Conocer {p.name} →
      </Link>
    </li>
  );
}

function passText(p: IssPass, tz: string): string {
  return `Aparece a las ${formatTime(p.start.at, tz)} por el ${compass(p.start.azimuth)}, sube hasta ${Math.round(p.peak.altitude)}° y se pierde por el ${compass(p.end.azimuth)} a las ${formatTime(p.end.at, tz)}.`;
}

function IssCard({ tonight }: { tonight: Tonight }) {
  const tz = tonight.location.timeZone;
  const next = tonight.nights.slice(1).find((n) => n.issPasses > 0);
  return (
    <li className={`${card} bg-ink text-cream`}>
      <h3 className="m-0 text-[26px] font-extrabold leading-none tracking-tight">Estación Espacial</h3>
      <p className="m-0 font-mono text-[12px]">Se ve como una estrella brillante que cruza el cielo sin parpadear, en pocos minutos.</p>
      {tonight.iss === null ? (
        <p className="m-0">No pudimos obtener su órbita ahora mismo.</p>
      ) : tonight.iss.length === 0 ? (
        <p className="m-0">
          Esta noche no pasa de forma visible.{next ? ` El ${formatNight(next.date)} sí.` : ""}
        </p>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {tonight.iss.map((p) => (
            <li key={p.start.at} className="flex items-start gap-3">
              <Arrow azimuth={p.start.azimuth} />
              <div className="flex flex-col gap-1">
                <span className="leading-snug">{passText(p, tz)}</span>
                {p.peak.altitude < 20 && (
                  <span className="font-mono text-[12px] text-mustard">Paso bajo y corto: necesitas el horizonte despejado.</span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

export function WhatToSee({ tonight }: { tonight: Tonight }) {
  const tz = tonight.location.timeZone;
  const { sun, moon, planets } = tonight.sky;
  const visible = planets.filter((p) => p.visible);
  const hidden = planets.filter((p) => !p.visible);
  const moonNote = MOON_INTERFERENCE[tonight.nights[0]?.moonInterference ?? "none"];

  return (
    <div className="flex flex-col gap-5">
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-[18px] p-0">
        {visible.map((p) => <PlanetCard key={p.slug} p={p} tz={tz} />)}

        <li className={`${card} bg-mustard`}>
          <h3 className="m-0 text-[26px] font-extrabold leading-none tracking-tight">{MOON_PHASE_NAMES[moon.phase]}</h3>
          <p className="m-0 font-mono text-[13px]">{Math.round(moon.illumination * 100)}% iluminada</p>
          <p className="m-0 leading-snug">
            {moon.rise ? `Sale a las ${formatTime(moon.rise, tz)}` : "No sale esta noche"}
            {moon.set ? ` y se pone a las ${formatTime(moon.set, tz)}.` : "."}
          </p>
          <p className="m-0 font-mono text-[12px] leading-snug">{moonNote}</p>
        </li>

        <li className={`${card} bg-white`}>
          <h3 className="m-0 text-[26px] font-extrabold leading-none tracking-tight">Sol</h3>
          <p className="m-0 leading-snug">
            {sun.set ? `Se pone a las ${formatTime(sun.set, tz)}` : "No se pone esta noche"}
            {sun.rise ? ` y sale a las ${formatTime(sun.rise, tz)}.` : "."}
          </p>
          <p className="m-0 font-mono text-[12px] leading-snug">
            {sun.darkStart && sun.darkEnd
              ? `Cielo completamente oscuro de ${formatTime(sun.darkStart, tz)} a ${formatTime(sun.darkEnd, tz)}.`
              : "El cielo no llega a oscurecer del todo esta noche."}
          </p>
        </li>

        <IssCard tonight={tonight} />
      </ul>

      {hidden.length > 0 && (
        <p className="m-0 font-mono text-[13px]">
          {hidden.length === 1 ? "No se ve" : "No se ven"} esta noche: {hidden.map((p) => p.name).join(", ")} (
          {hidden.length === 1 ? "está" : "están"} bajo el horizonte o demasiado cerca del Sol).
        </p>
      )}
    </div>
  );
}
