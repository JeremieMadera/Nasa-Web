import { beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app, resetDb } from "./helpers";

// Its own file: the limiter's memory store starts empty for each test file.
beforeAll(resetDb);

describe("sign-in rate limit", () => {
  it("blocks after 10 failed attempts, and successful ones do not count", async () => {
    const agent = request(app);
    await agent.post("/api/auth/register").send({ email: "rl@test.dev", password: "orbita-lunar-42" }).expect(201);
    for (let i = 0; i < 3; i++) {
      await agent.post("/api/auth/login").send({ email: "rl@test.dev", password: "orbita-lunar-42" }).expect(200);
    }
    for (let i = 0; i < 10; i++) {
      await agent.post("/api/auth/login").send({ email: "rl@test.dev", password: "wrong" }).expect(401);
    }
    const blocked = await agent.post("/api/auth/login").send({ email: "rl@test.dev", password: "orbita-lunar-42" });
    expect(blocked.status).toBe(429);
    expect(blocked.body.message).toMatch(/Too many attempts/);
  });
});
