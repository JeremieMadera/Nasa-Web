import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, prisma, resetDb, signedInAgent } from "./helpers";

beforeEach(resetDb);

const saturn = { type: "PLANET", externalId: "saturn", title: "Saturno", subtitle: "Planeta 06", href: "/sistema-solar?planeta=saturn" };
const asteroid = {
  type: "ASTEROID",
  externalId: "2004LY5",
  title: "2004 LY5",
  imageUrl: "https://images.example.org/a.jpg",
  href: "/asteroides?desde=2026-12-17",
};

describe("/api/favorites", () => {
  it("needs a session", async () => {
    expect((await request(app).get("/api/favorites")).status).toBe(401);
    expect((await request(app).post("/api/favorites").send(saturn)).status).toBe(401);
    expect((await request(app).delete("/api/favorites/PLANET/saturn")).status).toBe(401);
  });

  it("saves, lists newest first, filters by type and removes", async () => {
    const { agent } = await signedInAgent();
    expect((await agent.get("/api/favorites")).body).toEqual([]);

    const created = await agent.post("/api/favorites").send(saturn);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ ...saturn, id: expect.any(String), createdAt: expect.any(String) });
    await agent.post("/api/favorites").send(asteroid).expect(201);

    const list = await agent.get("/api/favorites");
    expect(list.body.map((f: { externalId: string }) => f.externalId)).toEqual(["2004LY5", "saturn"]);
    const onlyPlanets = await agent.get("/api/favorites?type=PLANET");
    expect(onlyPlanets.body).toHaveLength(1);

    await agent.delete("/api/favorites/PLANET/saturn").expect(204);
    await agent.delete("/api/favorites/PLANET/saturn").expect(204); // already gone: still fine
    expect((await agent.get("/api/favorites")).body).toHaveLength(1);
  });

  it("saving twice keeps one copy and answers 200 the second time", async () => {
    const { agent } = await signedInAgent();
    const first = await agent.post("/api/favorites").send(saturn).expect(201);
    const again = await agent.post("/api/favorites").send(saturn).expect(200);
    expect(again.body.id).toBe(first.body.id);
    expect(await prisma.favorite.count()).toBe(1);
  });

  it.each([
    ["unknown type", { ...saturn, type: "COMET" }],
    ["link to another site", { ...saturn, href: "https://evil.example" }],
    ["protocol-relative link", { ...saturn, href: "//evil.example" }],
    ["link to an unknown page", { ...saturn, href: "/admin" }],
    ["http image", { ...asteroid, imageUrl: "http://images.example.org/a.jpg" }],
    ["javascript: image", { ...asteroid, imageUrl: "javascript:alert(1)" }],
    ["empty title", { ...saturn, title: "  " }],
    ["very long id", { ...saturn, externalId: "x".repeat(101) }],
  ])("rejects %s", async (_name, body) => {
    const { agent } = await signedInAgent();
    expect((await agent.post("/api/favorites").send(body)).status).toBe(400);
  });

  it("users only see and delete their own favorites", async () => {
    const ada = await signedInAgent("ada@test.dev");
    const bob = await signedInAgent("bob@test.dev");
    await ada.agent.post("/api/favorites").send(saturn).expect(201);

    expect((await bob.agent.get("/api/favorites")).body).toEqual([]);
    await bob.agent.delete("/api/favorites/PLANET/saturn").expect(204);
    expect((await ada.agent.get("/api/favorites")).body).toHaveLength(1);
  });

  it("deleting a user deletes their favorites", async () => {
    const { agent, user } = await signedInAgent();
    await agent.post("/api/favorites").send(saturn).expect(201);
    await prisma.user.delete({ where: { id: user.id } });
    expect(await prisma.favorite.count()).toBe(0);
  });

  it("stops at 500 favorites per user", async () => {
    const { agent, user } = await signedInAgent();
    await prisma.favorite.createMany({
      data: Array.from({ length: 500 }, (_, i) => ({ userId: user.id, type: "ASTEROID" as const, externalId: String(i), title: `#${i}` })),
    });
    const res = await agent.post("/api/favorites").send(saturn);
    expect(res.status).toBe(409);
    // ...but re-saving one that already exists still works
    await agent.post("/api/favorites").send({ ...asteroid, externalId: "7" }).expect(200);
  });
});
