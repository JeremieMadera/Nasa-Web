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
    approachAt: approach.close_approach_date_full ?? approach.close_approach_date,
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
