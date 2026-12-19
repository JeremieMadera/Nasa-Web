import { Router } from "express";
import { z } from "zod";
import type { ObservingSite } from "@nasa-explorer/shared";
import type { ObservingSite as DbSite } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/http-error.js";
import { parse } from "../lib/validate.js";
import { requireAuth } from "../lib/auth.js";
import { isValidTimeZone } from "../sky/time.js";

export const sitesRouter = Router();
sitesRouter.use(requireAuth);

export const MAX_SITES = 20;

/** ~1 km: the same precision the sky and weather use; the exact spot is never stored. */
const round2 = (n: number) => Math.round(n * 100) / 100;

const newSite = z.object({
  name: z.string().trim().min(1).max(60),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  timeZone: z.string().max(64).refine(isValidTimeZone, "must be an IANA time zone").optional(),
});

const toSite = (s: DbSite): ObservingSite => ({
  id: s.id,
  name: s.name,
  lat: s.lat,
  lon: s.lon,
  timeZone: s.timeZone ?? undefined,
  createdAt: s.createdAt.toISOString(),
});

/** GET /api/sites -> the user's places, oldest first (the order they were added) */
sitesRouter.get("/", async (req, res) => {
  const rows = await prisma.observingSite.findMany({ where: { userId: req.userId }, orderBy: { createdAt: "asc" } });
  res.json(rows.map(toSite));
});

/** POST /api/sites -> 201 created, or 200 with the existing one if that spot is already saved */
sitesRouter.post("/", async (req, res) => {
  const body = parse(newSite, req.body);
  const lat = round2(body.lat);
  const lon = round2(body.lon);
  const existing = await prisma.observingSite.findUnique({ where: { userId_lat_lon: { userId: req.userId!, lat, lon } } });
  if (existing) {
    res.json(toSite(existing));
    return;
  }
  if ((await prisma.observingSite.count({ where: { userId: req.userId } })) >= MAX_SITES) {
    throw new HttpError(409, `You can save up to ${MAX_SITES} places`);
  }
  const created = await prisma.observingSite.create({
    data: { userId: req.userId!, name: body.name, lat, lon, timeZone: body.timeZone },
  });
  res.status(201).json(toSite(created));
});

/** DELETE /api/sites/:id -> 204 (also when it does not exist or belongs to someone else: nothing to tell) */
sitesRouter.delete("/:id", async (req, res) => {
  const p = parse(z.object({ id: z.string().min(1).max(40) }), req.params);
  await prisma.observingSite.deleteMany({ where: { id: p.id, userId: req.userId } });
  res.status(204).end();
});
