import { Router } from "express";
import { z } from "zod";
import type { EarthEvent, EpicImage } from "@nasa-explorer/shared";
import { getJson } from "../lib/nasa-client.js";
import { cached, HOUR, MINUTE } from "../lib/cache.js";
import { isoDate, parse } from "../lib/validate.js";

// EPIC (DSCOVR satellite, whole-Earth photos) and EONET (natural events) are public NASA
// services that need no API key.
const EPIC = "https://epic.gsfc.nasa.gov";
const EONET = "https://eonet.gsfc.nasa.gov";

interface RawEpic {
  identifier: string;
  caption: string;
  image: string;
  date: string; // "2026-12-16 00:31:45"
  centroid_coordinates: { lat: number; lon: number };
}

interface RawEvent {
  id: string;
  title: string;
  closed: string | null;
  categories: { id: string; title: string }[];
  sources: { id: string; url: string }[];
  geometry: { date: string; type: string; coordinates: unknown }[];
}

const CATEGORIES = [
  "drought", "dustHaze", "earthquakes", "floods", "landslides", "manmade", "seaLakeIce",
  "severeStorms", "snow", "tempExtremes", "volcanoes", "waterColor", "wildfires",
] as const;

export const earthRouter = Router();

/** GET /api/earth/epic?date=YYYY-MM-DD -> whole-Earth images for a day (latest day by default) */
earthRouter.get("/epic", async (req, res) => {
  const { date } = parse(z.object({ date: isoDate.optional() }), req.query);
  const images = await cached<EpicImage[]>(`epic:${date ?? "latest"}`, date ? 7 * 24 * HOUR : 3 * HOUR, async () => {
    const raw = await getJson<RawEpic[]>(EPIC, date ? `/api/natural/date/${date}` : "/api/natural");
    return raw.map((e) => {
      const [y, m, d] = e.date.slice(0, 10).split("-");
      return {
        id: e.identifier,
        caption: e.caption,
        date: e.date.replace(" ", "T") + "Z",
        imageUrl: `${EPIC}/archive/natural/${y}/${m}/${d}/jpg/${e.image}.jpg`,
        thumbUrl: `${EPIC}/archive/natural/${y}/${m}/${d}/thumbs/${e.image}.jpg`,
        lat: e.centroid_coordinates.lat,
        lon: e.centroid_coordinates.lon,
      };
    });
  });
  res.json(images);
});

const eventsQuery = z.object({
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(["open", "closed", "all"]).default("open"),
  days: z.coerce.number().int().min(1).max(365).default(30),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

/** GET /api/earth/events?category=wildfires&status=open&days=30&limit=50 -> natural events */
earthRouter.get("/events", async (req, res) => {
  const q = parse(eventsQuery, req.query);
  const key = `eonet:${q.category ?? "all"}:${q.status}:${q.days}:${q.limit}`;
  const events = await cached<EarthEvent[]>(key, 30 * MINUTE, async () => {
    const raw = await getJson<{ events: RawEvent[] }>(EONET, "/api/v3/events", {
      category: q.category,
      status: q.status,
      days: q.days,
      limit: q.limit,
    });
    return raw.events.map((e) => {
      const last = e.geometry.at(-1);
      const point =
        last?.type === "Point" && Array.isArray(last.coordinates) ? (last.coordinates as [number, number]) : null;
      return {
        id: e.id,
        title: e.title,
        category: e.categories[0]?.id ?? "unknown",
        categoryTitle: e.categories[0]?.title ?? "Desconocido",
        date: last?.date ?? "",
        coordinates: point,
        sourceUrl: e.sources[0]?.url,
        closed: e.closed !== null,
      };
    });
  });
  res.json(events);
});
