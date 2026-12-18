import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/http-error.js";

export const planetsRouter = Router();

/** GET /api/planets -> the eight planets, ordered from the Sun */
planetsRouter.get("/", async (_req, res) => {
  res.json(await prisma.planet.findMany({ orderBy: { order: "asc" } }));
});

/** GET /api/planets/:slug */
planetsRouter.get("/:slug", async (req, res) => {
  const planet = await prisma.planet.findUnique({ where: { slug: req.params.slug.toLowerCase() } });
  if (!planet) throw new HttpError(404, "Planet not found");
  res.json(planet);
});
