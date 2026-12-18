import type { CookieOptions, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import type { User as DbUser } from "../generated/prisma/client.js";
import type { User } from "@nasa-explorer/shared";
import { env } from "./env.js";
import { HttpError } from "./http-error.js";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 7;

export const cookieOptions: CookieOptions = {
  httpOnly: true, // not readable from JavaScript, so an XSS cannot steal it
  secure: env.isProduction, // HTTPS only in production
  sameSite: "lax", // not sent on cross-site POSTs (CSRF)
  path: "/api",
};

export const signSession = (userId: string) =>
  jwt.sign({}, env.jwtSecret, { subject: userId, expiresIn: `${SESSION_DAYS}d`, algorithm: "HS256" });

export const sessionCookie = { ...cookieOptions, maxAge: SESSION_DAYS * 86_400_000 };

/** User id from the session cookie, or null if there is none or it is invalid/expired. */
export function sessionUserId(token: unknown): string | null {
  if (typeof token !== "string" || !token) return null;
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    return typeof payload === "object" && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

declare module "express-serve-static-core" {
  interface Request {
    userId?: string;
  }
}

/** Rejects with 401 unless the request carries a valid session. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const id = sessionUserId(req.cookies?.[SESSION_COOKIE]);
  if (!id) throw new HttpError(401, "Not signed in");
  req.userId = id;
  next();
};

/** Only what the client may see: never the password hash. */
export const publicUser = (u: DbUser): User => ({ id: u.id, email: u.email, name: u.name, createdAt: u.createdAt.toISOString() });
