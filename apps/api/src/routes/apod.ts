import { Router } from "express";
import type { Apod } from "@nasa-explorer/shared";
import { nasaGet } from "../lib/nasa-client.js";
import { cached } from "../lib/cache.js";
import { HttpError } from "../lib/http-error.js";

interface RawApod {
  date: string;
  title: string;
  explanation: string;
  media_type: string;
  url: string;
  hdurl?: string;
  thumbnail_url?: string;
  copyright?: string;
}

const FIRST_APOD = "1995-06-16";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HOUR = 60 * 60 * 1000;

function toApod(r: RawApod): Apod {
  return {
    date: r.date,
    title: r.title,
    explanation: r.explanation,
    mediaType: r.media_type === "image" || r.media_type === "video" ? r.media_type : "other",
    url: r.url,
    hdUrl: r.hdurl,
    thumbnailUrl: r.thumbnail_url,
    copyright: r.copyright?.trim(),
  };
}

function parseDate(value: unknown, name: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !DATE_RE.test(value) || Number.isNaN(Date.parse(value))) {
    throw new HttpError(400, `${name} must be a date in YYYY-MM-DD format`);
  }
  if (value < FIRST_APOD) throw new HttpError(400, `${name} must be on or after ${FIRST_APOD}`);
  return value;
}

// APOD publishes on US Eastern time; a UTC "today" can be a day ahead and NASA rejects it.
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

export const apodRouter = Router();

/** GET /api/apod?date=YYYY-MM-DD  -> single picture (today by default) */
apodRouter.get("/", async (req, res) => {
  const date = parseDate(req.query.date, "date");
  const key = `apod:${date ?? "today"}`;
  // Past days never change; "today" is refreshed hourly.
  const ttl = date && date < today() ? 30 * 24 * HOUR : HOUR;
  const data = await cached(key, ttl, async () =>
    toApod(await nasaGet<RawApod>("/planetary/apod", { date, thumbs: "true" })),
  );
  res.json(data);
});

/** GET /api/apod/range?start=YYYY-MM-DD&end=YYYY-MM-DD  -> archive (max 31 days) */
apodRouter.get("/range", async (req, res) => {
  const start = parseDate(req.query.start, "start");
  const end = parseDate(req.query.end, "end") ?? today();
  if (!start) throw new HttpError(400, "start is required");
  if (start > end) throw new HttpError(400, "start must be before end");
  const days = (Date.parse(end) - Date.parse(start)) / (24 * HOUR);
  if (days > 31) throw new HttpError(400, "range cannot exceed 31 days");

  const ttl = end < today() ? 30 * 24 * HOUR : HOUR;
  const data = await cached(`apod:${start}:${end}`, ttl, async () => {
    const raw = await nasaGet<RawApod[]>("/planetary/apod", { start_date: start, end_date: end, thumbs: "true" });
    return raw.map(toApod).reverse(); // newest first
  });
  res.json(data);
});
