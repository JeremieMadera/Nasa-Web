import { Router } from "express";
import { z } from "zod";
import type { MarsCamera, MarsPhoto, MarsPhotoPage, Rover, RoverInfo } from "@nasa-explorer/shared";
import { getJson } from "../lib/nasa-client.js";
import { cached, DAY, HOUR } from "../lib/cache.js";
import { HttpError } from "../lib/http-error.js";
import { parse } from "../lib/validate.js";

/*
 * Raw images published by JPL on mars.nasa.gov. These are the feeds behind NASA's own
 * raw-image galleries; they are public but not a documented API, so every response is
 * checked before use. Curiosity and Perseverance use different feeds and field names.
 */
const BASE = "https://mars.nasa.gov";

// Kept here (not imported) because the API only takes types from the shared package at runtime.
const ROVERS = ["curiosity", "perseverance"] as const satisfies readonly Rover[];

const MISSIONS: Record<Rover, Omit<RoverInfo, "latestSol" | "totalImages">> = {
  curiosity: {
    rover: "curiosity",
    name: "Curiosity",
    launchDate: "2011-11-26",
    landingDate: "2012-08-06",
    landingSite: "Cráter Gale",
    cameras: [
      { code: "MAST_LEFT", name: "Mastcam izquierda" },
      { code: "MAST_RIGHT", name: "Mastcam derecha" },
      { code: "NAV_LEFT_B", name: "Navcam izquierda" },
      { code: "NAV_RIGHT_B", name: "Navcam derecha" },
      { code: "FHAZ_LEFT_B", name: "Hazcam frontal izquierda" },
      { code: "FHAZ_RIGHT_B", name: "Hazcam frontal derecha" },
      { code: "RHAZ_LEFT_B", name: "Hazcam trasera izquierda" },
      { code: "RHAZ_RIGHT_B", name: "Hazcam trasera derecha" },
      { code: "MAHLI", name: "MAHLI (lupa de mano)" },
      { code: "CHEMCAM_RMI", name: "ChemCam (cámara remota)" },
      { code: "MARDI", name: "MARDI (descenso)" },
    ],
  },
  perseverance: {
    rover: "perseverance",
    name: "Perseverance",
    launchDate: "2020-07-30",
    landingDate: "2021-02-18",
    landingSite: "Cráter Jezero",
    cameras: [
      { code: "MCZ_LEFT", name: "Mastcam-Z izquierda" },
      { code: "MCZ_RIGHT", name: "Mastcam-Z derecha" },
      { code: "NAVCAM_LEFT", name: "Navcam izquierda" },
      { code: "NAVCAM_RIGHT", name: "Navcam derecha" },
      { code: "FRONT_HAZCAM_LEFT_A", name: "Hazcam frontal izquierda" },
      { code: "FRONT_HAZCAM_RIGHT_A", name: "Hazcam frontal derecha" },
      { code: "REAR_HAZCAM_LEFT", name: "Hazcam trasera izquierda" },
      { code: "REAR_HAZCAM_RIGHT", name: "Hazcam trasera derecha" },
      { code: "SUPERCAM_RMI", name: "SuperCam (cámara remota)" },
      { code: "SHERLOC_WATSON", name: "WATSON (SHERLOC)" },
      { code: "SKYCAM", name: "SkyCam (MEDA)" },
    ],
  },
};

const cameraName = (rover: Rover, code: string) =>
  MISSIONS[rover].cameras.find((c) => c.code === code)?.name ?? code.replaceAll("_", " ");

// Neither feed can exclude thumbnails server-side, so a whole sol is downloaded once
// (typically 100-600 images), cleaned, cached, then filtered and paginated here.
const FEED_PAGE = 100;
const MAX_FEED_PAGES = 15;

// ---- Curiosity (MSL) ----
interface MslItem {
  id: number;
  sol: number;
  instrument: string;
  url: string;
  https_url?: string;
  date_taken: string;
  is_thumbnail?: boolean;
  extended?: { sample_type?: string };
}

async function curiosityPage(page: number, perPage: number, sol?: number) {
  const params: Record<string, string | number> = {
    order: "sol desc,date_taken desc",
    per_page: perPage,
    page,
    condition_1: "msl:mission",
  };
  if (sol !== undefined) {
    params.condition_2 = `${sol}:sol:gte`;
    params.condition_3 = `${sol}:sol:lte`;
  }
  const raw = await getJson<{ items?: MslItem[]; total?: number }>(BASE, "/api/v1/raw_image_items/", params);
  if (!Array.isArray(raw.items)) throw new HttpError(502, "Unexpected response from the Curiosity raw image feed");
  const photos = raw.items
    .filter((i) => !i.is_thumbnail && i.extended?.sample_type !== "thumbnail")
    .map((i): MarsPhoto => {
      const src = (i.https_url ?? i.url).replace(/^http:/, "https:");
      return {
        id: `msl-${i.id}`,
        sol: i.sol,
        takenAt: i.date_taken,
        camera: i.instrument,
        cameraName: cameraName("curiosity", i.instrument),
        imgSrc: src,
        fullSrc: src,
        rover: "curiosity",
      };
    });
  return { total: raw.total ?? raw.items.length, raw: raw.items.length, photos };
}

// ---- Perseverance (Mars 2020) ----
interface M20Item {
  imageid: string;
  sol: number;
  date_taken_utc: string;
  sample_type?: string;
  camera: { instrument: string };
  image_files: { small?: string; medium?: string; large?: string; full_res?: string };
}

async function perseverancePage(page: number, perPage: number, sol?: number) {
  const params: Record<string, string | number> = {
    feed: "raw_images",
    category: "mars2020",
    feedtype: "json",
    num: perPage,
    page,
    order: "sol desc",
  };
  if (sol !== undefined) {
    params.condition_2 = `${sol}:sol:gte`;
    params.condition_3 = `${sol}:sol:lte`;
  }
  const raw = await getJson<{ images?: M20Item[]; total_results?: number }>(BASE, "/rss/api/", params);
  if (!Array.isArray(raw.images)) throw new HttpError(502, "Unexpected response from the Perseverance raw image feed");
  const photos = raw.images
    .filter((i) => i.sample_type?.toLowerCase() !== "thumbnail")
    .map((i): MarsPhoto => {
      const f = i.image_files;
      const web = f.medium ?? f.large ?? f.small ?? f.full_res ?? "";
      return {
        id: `m20-${i.imageid}`,
        sol: i.sol,
        takenAt: i.date_taken_utc.endsWith("Z") ? i.date_taken_utc : `${i.date_taken_utc}Z`,
        camera: i.camera.instrument,
        cameraName: cameraName("perseverance", i.camera.instrument),
        imgSrc: web,
        fullSrc: f.large ?? f.full_res ?? web,
        rover: "perseverance",
      };
    });
  return { total: raw.total_results ?? raw.images.length, raw: raw.images.length, photos };
}

const feeds = { curiosity: curiosityPage, perseverance: perseverancePage };

/** Every non-thumbnail photo of one sol, newest first. */
async function fetchSol(r: Rover, sol: number): Promise<MarsPhoto[]> {
  const all: MarsPhoto[] = [];
  for (let page = 0; page < MAX_FEED_PAGES; page++) {
    const chunk = await feeds[r](page, FEED_PAGE, sol);
    all.push(...chunk.photos);
    if (chunk.raw < FEED_PAGE || (page + 1) * FEED_PAGE >= chunk.total) break;
  }
  return all.sort((a, b) => b.takenAt.localeCompare(a.takenAt));
}

const rover = z.enum(ROVERS);
const PER_PAGE = 50;

async function latestSol(r: Rover): Promise<{ sol: number; total: number }> {
  return cached(`mars:latest:${r}`, 3 * HOUR, async () => {
    const first = await feeds[r](0, 5);
    const sol = first.photos[0]?.sol;
    if (sol === undefined) throw new HttpError(502, "No photos returned by the raw image feed");
    return { sol, total: first.total };
  });
}

export const marsRouter = Router();

/** GET /api/mars/rovers -> both missions with their latest sol */
marsRouter.get("/rovers", async (_req, res) => {
  const infos = await Promise.all(
    ROVERS.map(async (r): Promise<RoverInfo> => {
      const latest = await latestSol(r);
      return { ...MISSIONS[r], latestSol: latest.sol, totalImages: latest.total };
    }),
  );
  res.json(infos);
});

/** GET /api/mars/rovers/:rover */
marsRouter.get("/rovers/:rover", async (req, res) => {
  const r = parse(rover, req.params.rover.toLowerCase());
  const latest = await latestSol(r);
  res.json({ ...MISSIONS[r], latestSol: latest.sol, totalImages: latest.total } satisfies RoverInfo);
});

const photosQuery = z.object({
  rover,
  sol: z.coerce.number().int().min(0).max(100_000).optional(),
  camera: z
    .string()
    .regex(/^[A-Za-z0-9_]{2,32}$/, "is not a valid camera code")
    .transform((s) => s.toUpperCase())
    .optional(),
  page: z.coerce.number().int().min(1).max(200).default(1),
});

/** GET /api/mars/photos?rover=curiosity&sol=4000&camera=MAST_LEFT&page=1 (latest sol by default; 50 per page) */
marsRouter.get("/photos", async (req, res) => {
  const q = parse(photosQuery, req.query);
  const latest = (await latestSol(q.rover)).sol;
  const sol = q.sol ?? latest;
  if (sol > latest) throw new HttpError(404, `No photos yet for sol ${sol}; the latest is ${latest}`);

  // A sol that is several days old is complete; the latest ones are still being downlinked.
  const ttl = sol < latest - 3 ? 30 * DAY : HOUR;
  const photos = await cached<MarsPhoto[]>(`mars:sol:${q.rover}:${sol}`, ttl, () => fetchSol(q.rover, sol));

  const counts = new Map<string, number>();
  for (const p of photos) counts.set(p.camera, (counts.get(p.camera) ?? 0) + 1);
  const filtered = q.camera ? photos.filter((p) => p.camera === q.camera) : photos;
  const start = (q.page - 1) * PER_PAGE;

  const body: MarsPhotoPage = {
    rover: q.rover,
    sol,
    camera: q.camera,
    page: q.page,
    total: filtered.length,
    hasMore: start + PER_PAGE < filtered.length,
    cameras: [...counts].map(([code, count]) => ({ code, name: cameraName(q.rover, code), count })),
    photos: filtered.slice(start, start + PER_PAGE),
  };
  res.json(body);
});

/** GET /api/mars/cameras/:rover -> camera codes and names */
marsRouter.get("/cameras/:rover", (req, res) => {
  const r = parse(rover, req.params.rover.toLowerCase());
  res.json(MISSIONS[r].cameras satisfies MarsCamera[]);
});
