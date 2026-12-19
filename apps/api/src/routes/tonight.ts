import { Router } from "express";
import { z } from "zod";
import type { CloudHour, IssPass, NightOutlook, Tonight } from "@nasa-explorer/shared";
import { HttpError } from "../lib/http-error.js";
import { isoDate, parse } from "../lib/validate.js";
import { nightSky } from "../sky/night.js";
import { issPasses, type Tle } from "../sky/iss.js";
import { assessNight, headline } from "../sky/recommend.js";
import { forecast, issTle, searchPlaces, type Forecast } from "../sky/sources.js";
import { DAY_MS, HOUR_MS, addDays, isValidTimeZone, localDate } from "../sky/time.js";

const NIGHTS = 7;

/** ~1 km: plenty for the sky and the weather, and the exact location is never stored or sent on. */
const round2 = (n: number) => Math.round(n * 100) / 100;

const query = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  date: isoDate.refine((d) => d >= "2000-01-01" && d <= "2100-12-31", "must be between 2000 and 2100").optional(),
  /** fallback when the weather service (which also resolves the zone) is down: the browser's zone */
  tz: z.string().max(64).refine(isValidTimeZone, "must be an IANA time zone").optional(),
});

async function settle<T>(what: string, p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (err) {
    console.warn(`[tonight] ${what} unavailable:`, (err as Error).message);
    return null;
  }
}

export const tonightRouter = Router();

/** GET /api/tonight?lat=&lon=[&date=YYYY-MM-DD][&tz=] -> what to see that night, and the next six */
tonightRouter.get("/", async (req, res) => {
  const q = parse(query, req.query);
  const lat = round2(q.lat);
  const lon = round2(q.lon);

  const [weather, tle]: [Forecast | null, Tle | null] = await Promise.all([
    settle("weather", forecast(lat, lon)),
    settle("ISS orbit", issTle()),
  ]);
  const timeZone = weather && isValidTimeZone(weather.timeZone) ? weather.timeZone : q.tz;
  if (!timeZone) throw new HttpError(502, "Could not reach Open-Meteo to find the time zone; send tz");

  // Before 6 am "tonight" is still the night that began yesterday.
  const date = q.date ?? localDate(new Date(Date.now() - 6 * HOUR_MS), timeZone);

  let first: Pick<Tonight, "sky" | "clouds" | "iss"> | null = null;
  const nights: NightOutlook[] = [];
  for (let i = 0; i < NIGHTS; i++) {
    const sky = nightSky(lat, lon, addDays(date, i), timeZone);
    const clouds: CloudHour[] = sky.hours.map((h) => ({ at: h.at, cloudCover: weather?.cloudCover[Date.parse(h.at)] ?? null }));

    // Only the hours between sunset and sunrise can have a visible pass.
    const noon = Date.parse(sky.hours[0].at);
    const passes: IssPass[] | null = tle
      ? issPasses(tle, lat, lon, new Date(sky.sun.set ?? noon), new Date(sky.sun.rise ?? noon + DAY_MS))
      : null;

    nights.push(
      assessNight({
        date: sky.date,
        hours: sky.hours.map((h, j) => ({ ...h, cloudCover: clouds[j].cloudCover })),
        moonIllumination: sky.moon.illumination,
        moonPhase: sky.moon.phase,
        issPasses: passes?.length ?? 0,
      }),
    );
    first ??= { sky, clouds, iss: passes };
  }

  const body: Tonight = {
    location: { lat, lon, timeZone },
    ...first!,
    nights,
    headline: headline(nights, timeZone),
    sources: { weather: weather !== null, iss: tle !== null },
  };
  res.json(body);
});

export const placesRouter = Router();

/** GET /api/places?q=valpa -> matching cities with their coordinates and time zone */
placesRouter.get("/", async (req, res) => {
  const q = parse(z.object({ q: z.string().trim().min(2).max(80) }), req.query);
  res.json(await searchPlaces(q.q));
});
