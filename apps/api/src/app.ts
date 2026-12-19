import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { authRouter } from "./routes/auth.js";
import { favoritesRouter } from "./routes/favorites.js";
import { apodRouter } from "./routes/apod.js";
import { planetsRouter } from "./routes/planets.js";
import { neoRouter } from "./routes/neo.js";
import { marsRouter } from "./routes/mars.js";
import { earthRouter } from "./routes/earth.js";
import { placesRouter, tonightRouter } from "./routes/tonight.js";
import { sitesRouter } from "./routes/sites.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";

const app = express();

// Number of proxies in front of the API, so rate limiting sees the real client IP:
// 1 behind Vite's proxy or nginx; 2 in production (Vercel's rewrite, then Render's proxy).
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "NASA Mission & Space Explorer API is running!",
  });
});

// Protects our NASA quota (1000 requests/hour with a personal key) from a single client.
app.use(
  "/api",
  rateLimit({
    windowMs: 60_000,
    limit: 120,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { status: "error", message: "Too many requests, try again in a minute" },
  }),
);

app.use("/api/auth", authRouter);
app.use("/api/favorites", favoritesRouter);
app.use("/api/apod", apodRouter);
app.use("/api/planets", planetsRouter);
app.use("/api/neo", neoRouter);
app.use("/api/mars", marsRouter);
app.use("/api/earth", earthRouter);
app.use("/api/tonight", tonightRouter);
app.use("/api/places", placesRouter);
app.use("/api/sites", sitesRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
