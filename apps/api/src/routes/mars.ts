import { Router } from "express";
import { z } from "zod";
import type { MarsPhoto, Rover, RoverManifest } from "@nasa-explorer/shared";
import { nasaGet } from "../lib/nasa-client.js";
import { cached, DAY, HOUR } from "../lib/cache.js";
import { HttpError } from "../lib/http-error.js";
import { isoDate, parse } from "../lib/validate.js";

interface RawPhoto {
  id: number;
  sol: number;
  earth_date: string;
  img_src: string;
  camera: { name: string; full_name: string };
  rover: { name: string };
}

interface RawManifest {
  photo_manifest: {
    name: string;
    status: string;
    launch_date: string;
    landing_date: string;
    max_sol: number;
    max_date: string;
    total_photos: number;
    photos: { sol: number; earth_date: string; total_photos: number; cameras: string[] }[];
  };
}

// Kept here (not imported) because the API only takes types from the shared package at runtime.
const ROVERS = ["curiosity", "perseverance", "opportunity", "spirit"] as const satisfies readonly Rover[];
const rover = z.enum(ROVERS);

const photosQuery = z
  .object({
    rover,
    date: isoDate.optional(),
    sol: z.coerce.number().int().min(0).optional(),
    camera: z
      .string()
      .regex(/^[a-zA-Z_]{2,16}$/, "is not a valid camera code")
      .transform((s) => s.toLowerCase())
      .optional(),
    page: z.coerce.number().int().min(1).max(100).default(1),
  })
  .refine((q) => q.date === undefined || q.sol === undefined, "use either date or sol, not both");

export const marsRouter = Router();

/** GET /api/mars/rovers/:rover -> mission manifest (status, dates, cameras, recent sols) */
marsRouter.get("/rovers/:rover", async (req, res) => {
  const name = parse(rover, req.params.rover.toLowerCase());
  const manifest = await cached<RoverManifest>(`mars:manifest:${name}`, 12 * HOUR, async () => {
    const { photo_manifest: m } = await nasaGet<RawManifest>(`/mars-photos/api/v1/manifests/${name}`);
    const recent = [...m.photos].sort((a, b) => b.sol - a.sol).slice(0, 30);
    return {
      name: m.name,
      status: m.status,
      launchDate: m.launch_date,
      landingDate: m.landing_date,
      maxSol: m.max_sol,
      maxDate: m.max_date,
      totalPhotos: m.total_photos,
      cameras: [...new Set(m.photos.flatMap((p) => p.cameras))].sort(),
      recentSols: recent.map((p) => ({ sol: p.sol, earthDate: p.earth_date, totalPhotos: p.total_photos, cameras: p.cameras })),
    };
  });
  res.json(manifest);
});

/** GET /api/mars/photos?rover=curiosity&date=YYYY-MM-DD|sol=N&camera=NAVCAM&page=1 (25 per page) */
marsRouter.get("/photos", async (req, res) => {
  const q = parse(photosQuery, req.query);
  // Without date or sol, use the rover's latest day with photos.
  const when = q.date ? { earth_date: q.date } : q.sol !== undefined ? { sol: q.sol } : undefined;
  const key = `mars:photos:${q.rover}:${q.date ?? (q.sol !== undefined ? `sol${q.sol}` : "latest")}:${q.camera ?? "all"}:${q.page}`;

  const photos = await cached<MarsPhoto[]>(key, when ? DAY : 3 * HOUR, async () => {
    const path = when
      ? `/mars-photos/api/v1/rovers/${q.rover}/photos`
      : `/mars-photos/api/v1/rovers/${q.rover}/latest_photos`;
    const raw = await nasaGet<{ photos?: RawPhoto[]; latest_photos?: RawPhoto[] }>(path, { ...when, camera: q.camera, page: q.page });
    const list = raw.photos ?? raw.latest_photos;
    if (!list) throw new HttpError(502, "Unexpected response from Mars Rover Photos API");
    return list.map((p) => ({
      id: p.id,
      sol: p.sol,
      earthDate: p.earth_date,
      camera: p.camera.name,
      cameraName: p.camera.full_name,
      imgSrc: p.img_src.replace(/^http:/, "https:"),
      rover: p.rover.name,
    }));
  });
  res.json(photos);
});
