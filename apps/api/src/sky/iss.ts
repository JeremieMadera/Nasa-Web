import * as Astronomy from "astronomy-engine";
import * as satellite from "satellite.js";
import type { IssPass, SkyPosition } from "@nasa-explorer/shared";
import { MINUTE_MS } from "./time.js";
import { MIN_ALTITUDE, PLANET_SUN_LIMIT, position } from "./night.js";

const STEP_MS = 20_000;
const deg = (rad: number) => (rad * 180) / Math.PI;
const round = (n: number) => Math.round(n * 10) / 10;

export interface Tle {
  line1: string;
  line2: string;
}

/** Parses CelesTrak's 3-line TLE text ("ISS (ZARYA)\n1 ...\n2 ..."). */
export function parseTle(text: string): Tle {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const line1 = lines.find((l) => l.startsWith("1 "));
  const line2 = lines.find((l) => l.startsWith("2 "));
  if (!line1 || !line2) throw new Error("not a TLE");
  return { line1, line2 };
}

/**
 * Passes of the ISS someone can actually see from (lat, lon) between `from` and `to`:
 * the station at least 10° up, lit by the Sun, while the observer's sky is dark (Sun below -6°).
 * Pure: the orbit comes in as a TLE, so it can be tested with a fixed one.
 */
export function issPasses(tle: Tle, lat: number, lon: number, from: Date, to: Date): IssPass[] {
  const satrec = satellite.twoline2satrec(tle.line1, tle.line2);
  const observer = { latitude: (lat * Math.PI) / 180, longitude: (lon * Math.PI) / 180, height: 0 };
  const astroObserver = new Astronomy.Observer(lat, lon, 0);

  const passes: IssPass[] = [];
  let current: SkyPosition[] = [];
  const close = () => {
    if (current.length > 1) {
      const peak = current.reduce((a, b) => (b.altitude > a.altitude ? b : a));
      passes.push({ start: current[0], peak, end: current[current.length - 1] });
    }
    current = [];
  };

  for (let t = from.getTime(); t <= to.getTime(); t += STEP_MS) {
    const at = new Date(t);
    const pv = satellite.propagate(satrec, at);
    if (!pv) {
      close();
      continue;
    }
    const look = satellite.ecfToLookAngles(observer, satellite.eciToEcf(pv.position, satellite.gstime(at)));
    const altitude = deg(look.elevation);
    const visible =
      altitude >= MIN_ALTITUDE &&
      position(Astronomy.Body.Sun, at, astroObserver).altitude <= PLANET_SUN_LIMIT &&
      satellite.shadowFraction(satellite.sunPos(satellite.jday(at)).rsun, pv.position) < 0.5;
    if (visible) {
      current.push({
        at: new Date(Math.round(t / MINUTE_MS) * MINUTE_MS).toISOString(),
        altitude: round(altitude),
        azimuth: round(deg(look.azimuth)),
      });
    } else {
      close();
    }
  }
  close();
  return passes;
}
