import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "./prisma.js";

/**
 * Two-level cache for NASA responses:
 *   1. in memory (fast, per process)
 *   2. Postgres `ApiCache` table (survives restarts, shared between instances)
 * If the database is down the cache degrades to memory only; requests never fail because of it.
 */
interface Entry {
  value: unknown;
  expiresAt: number;
}

const memory = new Map<string, Entry>();
const MAX_MEMORY_ENTRIES = 500;

function remember(key: string, value: unknown, expiresAt: number) {
  if (memory.size >= MAX_MEMORY_ENTRIES) {
    const oldest = memory.keys().next().value;
    if (oldest !== undefined) memory.delete(oldest);
  }
  memory.set(key, { value, expiresAt });
}

async function readDb(key: string): Promise<Entry | undefined> {
  try {
    const row = await prisma.apiCache.findUnique({ where: { key } });
    if (row && row.expiresAt.getTime() > Date.now()) return { value: row.value, expiresAt: row.expiresAt.getTime() };
  } catch (err) {
    console.warn("[cache] db read failed:", (err as Error).message);
  }
  return undefined;
}

async function writeDb(key: string, value: unknown, expiresAt: number) {
  try {
    const data = { value: value as Prisma.InputJsonValue, expiresAt: new Date(expiresAt) };
    await prisma.apiCache.upsert({ where: { key }, create: { key, ...data }, update: data });
  } catch (err) {
    console.warn("[cache] db write failed:", (err as Error).message);
  }
}

export async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = memory.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  const stored = await readDb(key);
  if (stored) {
    remember(key, stored.value, stored.expiresAt);
    return stored.value as T;
  }

  const value = await load();
  const expiresAt = Date.now() + ttlMs;
  remember(key, value, expiresAt);
  await writeDb(key, value, expiresAt);
  return value;
}

/** Empties the in-memory level (the database level is left alone). */
export function clearMemoryCache() {
  memory.clear();
}

/** Deletes expired rows; run periodically. */
export async function purgeExpired(): Promise<number> {
  const { count } = await prisma.apiCache.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return count;
}

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
