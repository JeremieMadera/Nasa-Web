import { randomBytes } from "node:crypto";

const isProduction = process.env.NODE_ENV === "production";

function jwtSecret(): string {
  const s = process.env.JWT_SECRET;
  if (s && s.length >= 32) return s;
  if (isProduction) throw new Error("JWT_SECRET must be set (at least 32 characters) in production");
  console.warn("[env] JWT_SECRET not set (or shorter than 32 chars): using a random one, sessions end when the API restarts");
  return randomBytes(48).toString("hex");
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  nasaApiKey: process.env.NASA_API_KEY ?? "DEMO_KEY",
  isProduction,
  jwtSecret: jwtSecret(),
};

if (env.nasaApiKey === "DEMO_KEY") {
  console.warn("[env] NASA_API_KEY not set, using DEMO_KEY (rate-limited). Get a free key at https://api.nasa.gov");
}
