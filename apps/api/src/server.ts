import "dotenv/config";
import { env } from "./lib/env.js";
import { prisma } from "./lib/prisma.js";
import { purgeExpired, HOUR } from "./lib/cache.js";
import app from "./app.js";

const server = app.listen(env.port, () => {
  console.log(`API server running on port ${env.port}`);
});

const purge = () =>
  purgeExpired()
    .then((n) => n && console.log(`[cache] purged ${n} expired entries`))
    .catch((err: Error) => console.warn("[cache] purge failed:", err.message));
purge();
setInterval(purge, HOUR).unref();

function shutdown(signal: string) {
  console.log(`${signal} received, shutting down`);
  server.close(() => {
    prisma.$disconnect().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
