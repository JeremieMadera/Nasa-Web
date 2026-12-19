import type { MoonInterference, MoonPhase, NightOutlook, ObservingWindow, Verdict } from "@nasa-explorer/shared";
import { HOUR_MS } from "./time.js";

/** An hour counts as dark when the Sun is this far down (end of nautical twilight: stars are out). */
export const DARK_HOUR_SUN = -12;
/** Cloud cover (%) under which the sky is "clear" for observing… */
export const CLEAR = 30;
/** …and under which there are still useful gaps. */
export const PATCHY = 60;

export interface NightInput {
  date: string;
  hours: { at: string; sunAltitude: number; moonAltitude: number; cloudCover: number | null }[];
  moonIllumination: number;
  moonPhase: MoonPhase;
  issPasses: number;
}

type Hour = NightInput["hours"][number];

/** Longest run of consecutive hours with cloud cover ≤ `max` (the earliest wins a tie). */
function longestRun(hours: Hour[], max: number): Hour[] {
  let best: Hour[] = [];
  let run: Hour[] = [];
  for (const h of hours) {
    if (h.cloudCover !== null && h.cloudCover <= max) {
      run.push(h);
      if (run.length > best.length) best = run;
    } else {
      run = [];
    }
  }
  return best;
}

const average = (ns: number[]) => Math.round(ns.reduce((a, b) => a + b, 0) / ns.length);

function toWindow(run: Hour[]): ObservingWindow {
  return {
    start: run[0].at,
    end: new Date(Date.parse(run[run.length - 1].at) + HOUR_MS).toISOString(),
    cloudCover: average(run.map((h) => h.cloudCover ?? 0)),
  };
}

export function moonInterference(dark: Hour[], illumination: number): MoonInterference {
  const upFraction = dark.length ? dark.filter((h) => h.moonAltitude > 0).length / dark.length : 0;
  if (illumination < 0.25 || upFraction === 0) return "none";
  if (illumination >= 0.6 && upFraction >= 0.5) return "strong";
  return "some";
}

/**
 * How good a night is for looking up, from its dark hours' cloud cover and the Moon.
 * Pure, so every case (clear, cloudy, full Moon, no darkness, no forecast) is easy to test.
 */
export function assessNight(n: NightInput): NightOutlook {
  const dark = n.hours.filter((h) => h.sunAltitude <= DARK_HOUR_SUN);
  const moon = moonInterference(dark, n.moonIllumination);
  const base = { date: n.date, moonInterference: moon, moonPhase: n.moonPhase, issPasses: n.issPasses };

  if (dark.length === 0) return { ...base, verdict: "bright", window: null, cloudCover: null };
  if (dark.some((h) => h.cloudCover === null)) return { ...base, verdict: "unknown", window: null, cloudCover: null };

  const cloudCover = average(dark.map((h) => h.cloudCover as number));
  const clear = longestRun(dark, CLEAR);
  let verdict: Verdict;
  let window: ObservingWindow | null = null;
  if (clear.length >= 2) {
    verdict = moon === "none" ? "great" : "good";
    window = toWindow(clear);
  } else if (clear.length === 1) {
    verdict = "fair";
    window = toWindow(clear);
  } else {
    const patchy = longestRun(dark, PATCHY);
    verdict = patchy.length > 0 ? "fair" : "poor";
    window = patchy.length > 0 ? toWindow(patchy) : null;
  }
  return { ...base, verdict, window, cloudCover };
}

/** "21", "0" -> "00": local hour, as people say it. */
function hour(iso: string, timeZone: string): string {
  const h = new Intl.DateTimeFormat("es", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date(iso));
  return h === "0" ? "00" : h;
}

function weekday(date: string): string {
  return new Intl.DateTimeFormat("es", { weekday: "long", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

/** One sentence in plain Spanish for the first night, pointing to a better one if it is bad. */
export function headline(nights: NightOutlook[], timeZone: string): string {
  const [tonight, ...next] = nights;
  const between = (w: ObservingWindow) => `entre las ${hour(w.start, timeZone)} y las ${hour(w.end, timeZone)} h`;
  const betterIndex = next.findIndex((n) => n.verdict === "great" || n.verdict === "good");
  const better = betterIndex === -1 ? null : betterIndex === 0 ? "mañana" : `el ${weekday(next[betterIndex].date)}`;

  switch (tonight.verdict) {
    case "great":
      return `Excelente noche para observar ${between(tonight.window!)}`;
    case "good":
      return `Buena noche para observar ${between(tonight.window!)}`;
    case "fair":
      return `Noche regular: hay claros ${between(tonight.window!)}${better ? `; mejor ${better}` : ""}`;
    case "poor":
      return better ? `Nublado, mejor ${better}` : "Nublado esta noche, y los próximos días no pintan mejor";
    case "bright":
      return "Esta noche el cielo no llega a oscurecer lo suficiente para observar";
    case "unknown":
      return "Todavía no hay pronóstico del clima para esta noche: mira el cielo antes de salir";
  }
}
