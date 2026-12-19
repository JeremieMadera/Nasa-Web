import type { Place } from "@nasa-explorer/shared";
import { getJson, getText } from "../lib/nasa-client.js";
import { cached, DAY, HOUR } from "../lib/cache.js";
import { parseTle, type Tle } from "./iss.js";

/** Open-Meteo (https://open-meteo.com): free, no API key. */
const FORECAST = "https://api.open-meteo.com";
const GEOCODING = "https://geocoding-api.open-meteo.com";
/** CelesTrak asks clients not to fetch the same elements more than once every 2 hours. */
const CELESTRAK = "https://celestrak.org";
const ISS_NORAD_ID = 25544;

export interface Forecast {
  /** IANA zone of the coordinates, as Open-Meteo resolves it */
  timeZone: string;
  /** hourly cloud cover (%) by epoch milliseconds */
  cloudCover: Record<string, number | null>;
}

interface RawForecast {
  timezone: string;
  hourly: { time: number[]; cloud_cover: (number | null)[] };
}

/** 8 days of hourly cloud cover, so the 7th night still has its morning. Coordinates come pre-rounded. */
export function forecast(lat: number, lon: number): Promise<Forecast> {
  return cached(`weather:${lat}:${lon}`, HOUR, async () => {
    const raw = await getJson<RawForecast>(
      FORECAST,
      "/v1/forecast",
      { latitude: lat, longitude: lon, hourly: "cloud_cover", timezone: "auto", forecast_days: 8, timeformat: "unixtime" },
      "Open-Meteo",
    );
    const cloudCover: Forecast["cloudCover"] = {};
    raw.hourly.time.forEach((t, i) => {
      cloudCover[t * 1000] = raw.hourly.cloud_cover[i] ?? null;
    });
    return { timeZone: raw.timezone, cloudCover };
  });
}

interface RawPlace {
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  admin1?: string;
}

/** Cities matching `query`, best first. */
export function searchPlaces(query: string): Promise<Place[]> {
  return cached(`geocode:${query.toLowerCase()}`, 7 * DAY, async () => {
    const raw = await getJson<{ results?: RawPlace[] }>(
      GEOCODING,
      "/v1/search",
      { name: query, count: 6, language: "es", format: "json" },
      "Open-Meteo",
    );
    return (raw.results ?? [])
      .filter((p): p is RawPlace & { timezone: string } => Boolean(p.timezone))
      .map((p) => ({
        name: p.name,
        region: p.admin1 ?? "",
        country: p.country ?? "",
        lat: p.latitude,
        lon: p.longitude,
        timeZone: p.timezone,
      }));
  });
}

/** The ISS's current orbital elements. */
export function issTle(): Promise<Tle> {
  return cached("tle:iss", 6 * HOUR, async () =>
    parseTle(await getText(CELESTRAK, "/NORAD/elements/gp.php", { CATNR: ISS_NORAD_ID, FORMAT: "TLE" }, "CelesTrak")),
  );
}
