import { Router } from "express";
import type { Apod } from "@nasa-explorer/shared";
import { getJson } from "../lib/nasa-client.js";
import { cached, DAY, HOUR } from "../lib/cache.js";
import { nasaToday as today } from "../lib/validate.js";
import { HttpError } from "../lib/http-error.js";
import { decodeEntities, htmlToText } from "../lib/html.js";

/*
 * APOD moved to science.nasa.gov in 2026 and the old api.nasa.gov/planetary/apod
 * endpoint was retired. This uses NASA Science's public feed (no API key):
 *   /wp-json/wp/v2/apod-basic            -> latest days, newest first (25 per page)
 *   /wp-json/wp/v2/apod-basic/YYMMDD     -> one day (404 if there is none)
 *   ?date_from=YYMMDD&date_to=YYMMDD&page=N
 */
const SCIENCE = "https://science.nasa.gov";
const FEED = "/wp-json/wp/v2/apod-basic";
const PER_PAGE = 25;

export interface RawApod {
  date: string;
  title: string;
  media_type: string;
  explanation: string;
  credit?: string;
  copyright?: string;
  alt?: string;
  url?: string;
  hdurl?: string;
  basic_html?: string;
}

const FIRST_APOD = "1995-06-16";
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ASSETS = "https://assets.science.nasa.gov/";

/** 2026-12-17 -> 261217 */
const yymmdd = (date: string) => date.slice(2).replaceAll("-", "");

const https = (u: string | undefined) => {
  if (!u) return undefined;
  const url = decodeEntities(u.trim()).replace(/^\/\//, "https://").replace(/^http:\/\//, "https://");
  return url.startsWith("https://") ? url : undefined;
};

// Generic NASA logo used as hdurl when an old day has no proper one.
const isPlaceholder = (u?: string) => !u || /news-thumbnail\.png$/i.test(u);

/** NASA's image service: the original can be several MB, this serves web-sized copies. */
function resized(url: string | undefined, query = "") {
  if (!url) return undefined;
  const dynamic = url.startsWith(`${ASSETS}content/dam/`) ? url.replace(`${ASSETS}content/dam/`, `${ASSETS}dynamicimage/assets/`) : url;
  return dynamic.startsWith(`${ASSETS}dynamicimage/`) ? dynamic + query : url;
}
const THUMB = "?w=400&h=400&fit=crop";

const attr = (html: string, re: RegExp) => https(html.match(re)?.[1]);

function cleanExplanation(html: string): string {
  // The text is followed by extra notes ("<br><strong>Gallery:</strong> ...", "Tomorrow's picture").
  const main = html.replace(/^\s*<strong>\s*Explanation:\s*<\/strong>/i, "").split(/<br\s*\/?>\s*<strong>/i)[0];
  return htmlToText(main)
    .replace(/^Explanation:\s*/i, "")
    .replace(/\s*Tomorrow's picture:.*$/i, "")
    .trim();
}

export function toApod(r: RawApod): Apod {
  const html = r.basic_html ?? "";
  // "Video Credit & Copyright: Ana ; Music: ..." -> "Ana ; Music: ..." (the page already shows ©)
  const copyright = r.copyright
    ? htmlToText(r.copyright).replace(/^(?:(?:image|video|illustration|animation|text)\s+)?(?:credits?\s*(?:&|and)\s*)?copyright\s*:\s*|^(?:image|video)?\s*credits?\s*:\s*/i, "")
    : undefined;
  const alt = r.alt?.trim();
  const base = {
    date: r.date,
    title: decodeEntities(r.title).trim(),
    explanation: cleanExplanation(r.explanation ?? ""),
    copyright: copyright || undefined,
    alt: alt && !/^see explanation/i.test(alt) ? alt : undefined,
  };

  if (r.media_type === "video" || r.media_type === "iframe") {
    const mp4 = attr(html, /<source[^>]+src="([^"]+)"/i);
    const embed = attr(html, /<iframe[^>]+src="([^"]+)"/i);
    const youtube = embed?.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/)?.[1];
    const still = isPlaceholder(r.hdurl) ? undefined : https(r.hdurl);
    return {
      ...base,
      mediaType: "video",
      url: mp4 ?? embed ?? https(r.url) ?? `${SCIENCE}/apod/`,
      thumbnailUrl: youtube ? `https://img.youtube.com/vi/${youtube}/hqdefault.jpg` : resized(still, THUMB),
    };
  }

  // The picture in the page is the reliable one; hdurl is sometimes the placeholder logo.
  const img = attr(html, /<img[^>]+src="([^"]+)"/i);
  const full = isPlaceholder(r.hdurl) ? (attr(html, /<a[^>]+href="([^"]+\.(?:jpe?g|png|gif|webp|tiff?))"/i) ?? img) : https(r.hdurl);
  const shown = img ?? full;
  if (!shown) return { ...base, mediaType: "other", url: https(r.url) ?? `${SCIENCE}/apod/` };
  return {
    ...base,
    mediaType: "image",
    url: resized(shown) ?? shown,
    hdUrl: full ?? shown,
    thumbnailUrl: resized(shown, THUMB),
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

const science = <T>(path: string, params: Record<string, string | number | undefined> = {}) => getJson<T>(SCIENCE, path, params);

export const apodRouter = Router();

/** GET /api/apod?date=YYYY-MM-DD -> one picture; without date, the latest one published */
apodRouter.get("/", async (req, res) => {
  const date = parseDate(req.query.date, "date");
  if (!date) {
    // Today's picture may not be out yet, so "today" means the newest one.
    const latest = await cached("apod2:latest", HOUR, async () => {
      const [first] = await science<RawApod[]>(FEED, { per_page: 1 });
      if (!first) throw new HttpError(502, "NASA returned no pictures");
      return toApod(first);
    });
    res.json(latest);
    return;
  }
  // Past days never change; today's may still appear.
  const ttl = date < today() ? 30 * DAY : HOUR;
  const data = await cached(`apod2:${date}`, ttl, async () => {
    try {
      return toApod(await science<RawApod>(`${FEED}/${yymmdd(date)}`));
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) throw new HttpError(404, `There is no picture for ${date}`);
      throw err;
    }
  });
  res.json(data);
});

/** GET /api/apod/range?start=YYYY-MM-DD&end=YYYY-MM-DD -> archive, newest first (max 31 days) */
apodRouter.get("/range", async (req, res) => {
  const start = parseDate(req.query.start, "start");
  const end = parseDate(req.query.end, "end") ?? today();
  if (!start) throw new HttpError(400, "start is required");
  if (start > end) throw new HttpError(400, "start must be before end");
  const days = (Date.parse(end) - Date.parse(start)) / DAY;
  if (days > 31) throw new HttpError(400, "range cannot exceed 31 days");

  const ttl = end < today() ? 30 * DAY : HOUR;
  const data = await cached(`apod2:${start}:${end}`, ttl, async () => {
    const params = { date_from: yymmdd(start), date_to: yymmdd(end), per_page: PER_PAGE };
    const items = await science<RawApod[]>(FEED, params);
    // 25 per page, so a 31-day range can need a second page.
    if (items.length === PER_PAGE && days + 1 > PER_PAGE) items.push(...(await science<RawApod[]>(FEED, { ...params, page: 2 })));
    return items.map(toApod).sort((a, b) => b.date.localeCompare(a.date));
  });
  res.json(data);
});
