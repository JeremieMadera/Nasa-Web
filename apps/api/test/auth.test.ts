import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app, prisma, resetDb, signedInAgent } from "./helpers";

beforeEach(resetDb);

const register = (body: object) => request(app).post("/api/auth/register").send(body);
const login = (body: object) => request(app).post("/api/auth/login").send(body);
const sessionCookie = (res: request.Response) => ([] as string[]).concat(res.headers["set-cookie"] ?? []).find((c) => c.startsWith("session="));

describe("POST /api/auth/register", () => {
  it("creates the account, starts a session and never returns the password hash", async () => {
    const res = await register({ email: "  Ada@Example.COM ", password: "orbita-lunar-42", name: "Ada" });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: "ada@example.com", name: "Ada" });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|\$2[aby]\$/);

    const cookie = sessionCookie(res);
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\/api/i);
    expect(cookie).not.toMatch(/Secure/i); // only in production
  });

  it("stores a bcrypt hash, not the password", async () => {
    await register({ email: "hash@test.dev", password: "orbita-lunar-42" });
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "hash@test.dev" } });
    expect(user.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(user.passwordHash).not.toContain("orbita-lunar-42");
  });

  it.each([
    [{ email: "not-an-email", password: "orbita-lunar-42" }, /email/],
    [{ email: "a@test.dev", password: "short" }, /password/],
    [{ email: "a@test.dev", password: "ñ".repeat(40) }, /72 bytes/], // 80 bytes
    [{ password: "orbita-lunar-42" }, /email/],
  ])("rejects invalid input %#", async (body, message) => {
    const res = await register(body);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(message);
  });

  it("rejects a second account with the same email, whatever the case", async () => {
    await register({ email: "dup@test.dev", password: "orbita-lunar-42" });
    const res = await register({ email: "DUP@test.dev", password: "otra-contrasena" });
    expect(res.status).toBe(409);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(() => register({ email: "login@test.dev", password: "orbita-lunar-42" }));

  it("signs in with the right password (email case-insensitive)", async () => {
    const res = await login({ email: "LOGIN@test.dev", password: "orbita-lunar-42" });
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("login@test.dev");
    expect(sessionCookie(res)).toBeDefined();
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const wrong = await login({ email: "login@test.dev", password: "incorrecta" });
    const unknown = await login({ email: "nobody@test.dev", password: "incorrecta" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(sessionCookie(wrong)).toBeUndefined();
  });
});

describe("session", () => {
  it("GET /me returns the user while signed in, 401 after logout", async () => {
    const { agent, user } = await signedInAgent();
    const me = await agent.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(user.id);

    const out = await agent.post("/api/auth/logout");
    expect(out.status).toBe(204);
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });

  it("GET /me is 401 without a cookie", async () => {
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
  });

  it.each([
    ["garbage", "not.a.jwt"],
    ["signed with another secret", jwt.sign({}, "another-secret-another-secret-another-secret", { subject: "x" })],
    ["expired", jwt.sign({ exp: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET!, { subject: "x" })],
    ["unsigned (alg none)", jwt.sign({}, "", { algorithm: "none", subject: "x" } as jwt.SignOptions)],
  ])("rejects a %s token", async (_name, token) => {
    const res = await request(app).get("/api/auth/me").set("Cookie", `session=${token}`);
    expect(res.status).toBe(401);
  });

  it("a valid token for a deleted user is no longer accepted", async () => {
    const { agent, user } = await signedInAgent();
    await prisma.user.delete({ where: { id: user.id } });
    expect((await agent.get("/api/auth/me")).status).toBe(401);
  });
});
