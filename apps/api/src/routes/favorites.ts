import { Router } from "express";
import { z } from "zod";
import type { Favorite } from "@nasa-explorer/shared";
import type { Favorite as DbFavorite } from "../generated/prisma/client.js";
import { FavoriteType } from "../generated/prisma/enums.js";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/http-error.js";
import { parse } from "../lib/validate.js";
import { requireAuth } from "../lib/auth.js";

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);

const MAX_FAVORITES = 500;

const type = z.enum(FavoriteType);
const externalId = z.string().trim().min(1).max(100);
// Only links into this site's own pages, so a saved favorite can never point elsewhere.
const href = z
  .string()
  .max(300)
  .regex(/^\/(astronomia|marte|asteroides|sistema-solar|tierra)(\?[A-Za-z0-9=&%._:-]*)?$/, "must be a link to a page of this site");
const imageUrl = z.url({ protocol: /^https$/ }).max(1000);

const newFavorite = z.object({
  type,
  externalId,
  title: z.string().trim().min(1).max(300),
  subtitle: z.string().trim().max(300).optional(),
  imageUrl: imageUrl.optional(),
  href,
});

const extras = z.object({ subtitle: z.string().optional(), href: z.string() }).partial();

const toFavorite = (f: DbFavorite): Favorite => {
  const data = extras.safeParse(f.data);
  return {
    id: f.id,
    type: f.type,
    externalId: f.externalId,
    title: f.title,
    subtitle: data.success ? data.data.subtitle : undefined,
    imageUrl: f.imageUrl ?? undefined,
    href: (data.success && data.data.href) || "/",
    createdAt: f.createdAt.toISOString(),
  };
};

/** GET /api/favorites[?type=] -> newest first */
favoritesRouter.get("/", async (req, res) => {
  const q = parse(z.object({ type: type.optional() }), req.query);
  const rows = await prisma.favorite.findMany({
    where: { userId: req.userId, type: q.type },
    orderBy: { createdAt: "desc" },
  });
  res.json(rows.map(toFavorite));
});

/** POST /api/favorites -> 201 created, or 200 if it was already saved (idempotent) */
favoritesRouter.post("/", async (req, res) => {
  const body = parse(newFavorite, req.body);
  const key = { userId_type_externalId: { userId: req.userId!, type: body.type, externalId: body.externalId } };
  const existing = await prisma.favorite.findUnique({ where: key });
  if (existing) {
    res.json(toFavorite(existing));
    return;
  }
  if ((await prisma.favorite.count({ where: { userId: req.userId } })) >= MAX_FAVORITES) {
    throw new HttpError(409, `You can save up to ${MAX_FAVORITES} favorites`);
  }
  const created = await prisma.favorite.create({
    data: {
      userId: req.userId!,
      type: body.type,
      externalId: body.externalId,
      title: body.title,
      imageUrl: body.imageUrl,
      data: { subtitle: body.subtitle, href: body.href },
    },
  });
  res.status(201).json(toFavorite(created));
});

/** DELETE /api/favorites/:type/:externalId -> 204 (also when it was not saved) */
favoritesRouter.delete("/:type/:externalId", async (req, res) => {
  const p = parse(z.object({ type, externalId }), req.params);
  await prisma.favorite.deleteMany({ where: { userId: req.userId, type: p.type, externalId: p.externalId } });
  res.status(204).end();
});
