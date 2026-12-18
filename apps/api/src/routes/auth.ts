import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/http-error.js";
import { parse } from "../lib/validate.js";
import { SESSION_COOKIE, cookieOptions, publicUser, requireAuth, sessionCookie, signSession } from "../lib/auth.js";

export const authRouter = Router();

const BCRYPT_ROUNDS = 12;
// Compared against when the email does not exist, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

// Slows down password guessing: 10 attempts per 15 minutes per IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { status: "error", message: "Too many attempts, try again in 15 minutes" },
});

const email = z.string().trim().toLowerCase().pipe(z.email("must be a valid email")).pipe(z.string().max(254));
// bcrypt only uses the first 72 bytes
const password = z
  .string()
  .min(8, "must be at least 8 characters")
  .refine((p) => Buffer.byteLength(p) <= 72, "must be at most 72 bytes");

const registerBody = z.object({
  email,
  password,
  name: z.string().trim().max(60).optional().transform((n) => n || null),
});
const loginBody = z.object({ email, password: z.string().min(1).max(200) });

/** POST /api/auth/register -> 201 { user }, starts a session */
authRouter.post("/register", authLimiter, async (req, res) => {
  const body = parse(registerBody, req.body);
  if (await prisma.user.findUnique({ where: { email: body.email } })) {
    throw new HttpError(409, "An account with this email already exists");
  }
  const user = await prisma.user.create({
    data: { email: body.email, name: body.name, passwordHash: await bcrypt.hash(body.password, BCRYPT_ROUNDS) },
  });
  res.cookie(SESSION_COOKIE, signSession(user.id), sessionCookie);
  res.status(201).json({ user: publicUser(user) });
});

/** POST /api/auth/login -> 200 { user } or 401 */
authRouter.post("/login", authLimiter, async (req, res) => {
  const body = parse(loginBody, req.body);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  const ok = await bcrypt.compare(body.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, "Incorrect email or password");
  res.cookie(SESSION_COOKIE, signSession(user.id), sessionCookie);
  res.json({ user: publicUser(user) });
});

/** POST /api/auth/logout -> 204 */
authRouter.post("/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.status(204).end();
});

/** GET /api/auth/me -> 200 { user } or 401 */
authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) {
    res.clearCookie(SESSION_COOKIE, cookieOptions);
    throw new HttpError(401, "Not signed in");
  }
  res.json({ user: publicUser(user) });
});
