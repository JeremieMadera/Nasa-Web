import { Router } from "express";
import { z } from "zod";
import type { Asteroid, AsteroidFeed } from "@nasa-explorer/shared";
import { nasaGet } from "../lib/nasa-client.js";
import { cached, DAY, HOUR } from "../lib/cache.js";
import { HttpError } from "../lib/http-error.js";
import { daysBetween, isoDate, nasaToday, parse } from "../lib/validate.js";

interface RawNeo {
  id: string;
  name: string;
  nasa_jpl_url: string;
  is_potentially_hazardous_asteroid: boolean;
  estimated_diameter: { meters: { estimated_diameter_min: number; estimated_diameter_max: number } };
  close_approach_data: {
    close_approach_date: string;
    close_approach_date_full?: string;
    relative_velocity: { kilometers_per_second: string };
    miss_distance: { kilometers: string; lunar: string };
    orbiting_body: string;
  }[];
}

interface RawFeed {
  near_earth_objects: Record<string, RawNeo[]>;
}

const MONTHS: Record<string, string> = {
  Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
  Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
};

/** "2026-Dec-17 03:18" (UTC) -> "2026-12-17T03:18:00Z"; falls back to the plain date. */
function toIso(full: string | undefined, date: string): string {
  const m = full?.match(/^(\d{4})-([A-Z][a-z]{2})-(\d{2}) (\d{2}):(\d{2})$/);
  const month = m && MONTHS[m[2]];
  return m && month ? `${m[1]}-${month}-${m[3]}T${m[4]}:${m[5]}:00Z` : `${date}T00:00:00Z`;
}

function toAsteroid(n: RawNeo): Asteroid | null {
  const approach = n.close_approach_data.find((a) => a.orbiting_body === "Earth") ?? n.close_approach_data[0];
  if (!approach) return null;
  return {
    id: n.id,
    name: n.name.replace(/[()]/g, "").trim(),
    jplUrl: n.nasa_jpl_url,
    hazardous: n.is_potentially_hazardous_asteroid,
    diameterMinM: Math.round(n.estimated_diameter.meters.estimated_diameter_min),
    diameterMaxM: Math.round(n.estimated_diameter.meters.estimated_diameter_max),
    approachAt: toIso(approach.close_approach_date_full, approach.close_approach_date),
    velocityKmS: Number(approach.relative_velocity.kilometers_per_second),
    missDistanceKm: Number(approach.miss_distance.kilometers),
    missDistanceLunar: Number(approach.miss_distance.lunar),
  };
}

const query = z.object({
  start: isoDate.optional(),
  end: isoDate.optional(),
});

export const neoRouter = Router();

/** GET /api/neo?start=YYYY-MM-DD&end=YYYY-MM-DD -> close approaches (max 7 days; default: today) */
neoRouter.get("/", async (req, res) => {
  const q = parse(query, req.query);
  const start = q.start ?? nasaToday();
  const end = q.end ?? start;
  const span = daysBetween(start, end);
  if (span < 0) throw new HttpError(400, "start must be before end");
  if (span > 7) throw new HttpError(400, "range cannot exceed 7 days");

  // Ranges that touch today or the future can still change; the past cannot.
  const ttl = end < nasaToday() ? 7 * DAY : HOUR;
  const feed = await cached<AsteroidFeed>(`neo:${start}:${end}`, ttl, async () => {
    const raw = await nasaGet<RawFeed>("/neo/rest/v1/feed", { start_date: start, end_date: end });
    const asteroids = Object.values(raw.near_earth_objects)
      .flat()
      .map(toAsteroid)
      .filter((a): a is Asteroid => a !== null)
      .sort((a, b) => a.approachAt.localeCompare(b.approachAt));
    return { start, end, count: asteroids.length, asteroids };
  });
  res.json(feed);
});
