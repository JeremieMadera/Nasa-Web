import * as Astronomy from "astronomy-engine";
import type { MoonNight, MoonPhase, NightSky, PlanetVisibility, SkyHour, SunNight } from "@nasa-explorer/shared";
import { DAY_MS, HOUR_MS, MINUTE_MS, localNoon } from "./time.js";

const { Body } = Astronomy;

/** The planets anyone can see without a telescope. */
const PLANETS = [
  { body: Body.Mercury, slug: "mercury", name: "Mercurio" },
  { body: Body.Venus, slug: "venus", name: "Venus" },
  { body: Body.Mars, slug: "mars", name: "Marte" },
  { body: Body.Jupiter, slug: "jupiter", name: "Júpiter" },
  { body: Body.Saturn, slug: "saturn", name: "Saturno" },
] as const;

/** A planet counts as visible this high above the horizon (trees and buildings hide lower)… */
export const MIN_ALTITUDE = 10;
/** …with the Sun at least this far below it (end of civil twilight: bright planets show). */
export const PLANET_SUN_LIMIT = -6;
/** Full darkness: astronomical twilight is over. */
export const DARK_SUN_LIMIT = -18;

const STEP_MS = 10 * MINUTE_MS;

const round = (n: number, digits = 1) => Math.round(n * 10 ** digits) / 10 ** digits;
const iso = (d: Date) => new Date(Math.round(d.getTime() / MINUTE_MS) * MINUTE_MS).toISOString();

export function position(body: Astronomy.Body, at: Date, observer: Astronomy.Observer) {
  const eq = Astronomy.Equator(body, at, observer, true, true);
  const hor = Astronomy.Horizon(at, observer, eq.ra, eq.dec, "normal");
  return { altitude: hor.altitude, azimuth: hor.azimuth };
}

export function moonPhaseName(angle: number): MoonPhase {
  // MoonPhase() gives 0 = new, 90 = first quarter, 180 = full, 270 = last quarter.
  const names: MoonPhase[] = [
    "new", "waxing-crescent", "first-quarter", "waxing-gibbous",
    "full", "waning-gibbous", "last-quarter", "waning-crescent",
  ];
  return names[Math.floor((((angle % 360) + 360 + 22.5) % 360) / 45)];
}

/** An event, only if it happens between `from` and `to`. */
function between(t: Astronomy.AstroTime | null, from: Date, to: Date): string | null {
  return t && t.date >= from && t.date < to ? iso(t.date) : null;
}

/**
 * Everything about the night that starts on `date` at (lat, lon): Sun, Moon, naked-eye planets
 * and the hourly altitudes the weather is crossed with. Pure: no I/O, deterministic for its inputs.
 */
export function nightSky(lat: number, lon: number, date: string, timeZone: string): NightSky {
  const observer = new Astronomy.Observer(lat, lon, 0);
  const start = localNoon(date, timeZone);
  const end = new Date(start.getTime() + DAY_MS);

  const set = Astronomy.SearchRiseSet(Body.Sun, observer, -1, start, 1);
  const darkStart = Astronomy.SearchAltitude(Body.Sun, observer, -1, start, 1, DARK_SUN_LIMIT);
  const sun: SunNight = {
    set: between(set, start, end),
    rise: between(Astronomy.SearchRiseSet(Body.Sun, observer, +1, set?.date ?? start, 1), start, end),
    darkStart: between(darkStart, start, end),
    darkEnd: darkStart
      ? between(Astronomy.SearchAltitude(Body.Sun, observer, +1, darkStart.date, 1, DARK_SUN_LIMIT), start, end)
      : null,
  };

  const midnight = new Date(start.getTime() + DAY_MS / 2);
  const moon: MoonNight = {
    rise: between(Astronomy.SearchRiseSet(Body.Moon, observer, +1, start, 1), start, end),
    set: between(Astronomy.SearchRiseSet(Body.Moon, observer, -1, start, 1), start, end),
    phase: moonPhaseName(Astronomy.MoonPhase(midnight)),
    illumination: round(Astronomy.Illumination(Body.Moon, midnight).phase_fraction, 2),
  };

  // Sample the night every 10 minutes: simple, and precise enough for "look up at 21:40".
  const samples: { at: Date; sun: number }[] = [];
  for (let t = start.getTime(); t < end.getTime(); t += STEP_MS) {
    const at = new Date(t);
    samples.push({ at, sun: position(Body.Sun, at, observer).altitude });
  }

  const planets: PlanetVisibility[] = PLANETS.map(({ body, slug, name }) => {
    let from: Date | null = null;
    let to: Date | null = null;
    let best: { at: Date; altitude: number; azimuth: number } | null = null;
    for (const s of samples) {
      if (s.sun > PLANET_SUN_LIMIT) continue;
      const p = position(body, s.at, observer);
      if (p.altitude < MIN_ALTITUDE) continue;
      from ??= s.at;
      to = s.at;
      if (!best || p.altitude > best.altitude) best = { at: s.at, ...p };
    }
    return {
      slug,
      name,
      visible: best !== null,
      from: from && iso(from),
      to: to && iso(to),
      best: best && { at: iso(best.at), altitude: round(best.altitude), azimuth: round(best.azimuth) },
      magnitude: round(Astronomy.Illumination(body, best?.at ?? midnight).mag),
    };
  });

  const hours: SkyHour[] = samples
    .filter((s) => (s.at.getTime() - start.getTime()) % HOUR_MS === 0)
    .map((s) => ({
      at: iso(s.at),
      sunAltitude: round(s.sun),
      moonAltitude: round(position(Body.Moon, s.at, observer).altitude),
    }));

  return { date, timeZone, lat, lon, sun, moon, planets, hours };
}
