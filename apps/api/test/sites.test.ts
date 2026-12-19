import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, prisma, resetDb, signedInAgent } from "./helpers";
import { MAX_SITES } from "../src/routes/sites";

beforeEach(resetDb);

const valpo = { name: "Valparaíso", lat: -33.03604, lon: -71.62963, timeZone: "America/Santiago" };

describe("/api/sites", () => {
  it("needs a session", async () => {
    await request(app).get("/api/sites").expect(401);
    await request(app).post("/api/sites").send(valpo).expect(401);
    await request(app).delete("/api/sites/x").expect(401);
  });

  it("saves a place rounded to ~1 km and lists it", async () => {
    const { agent } = await signedInAgent();
    const created = await agent.post("/api/sites").send(valpo);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: "Valparaíso", lat: -33.04, lon: -71.63, timeZone: "America/Santiago" });

    // The exact coordinates never reach the database.
    const row = await prisma.observingSite.findFirstOrThrow();
    expect([row.lat, row.lon]).toEqual([-33.04, -71.63]);

    const list = await agent.get("/api/sites").expect(200);
    expect(list.body).toEqual([created.body]);
  });

  it("is idempotent for the same spot (after rounding)", async () => {
    const { agent } = await signedInAgent();
    const first = await agent.post("/api/sites").send(valpo).expect(201);
    const again = await agent.post("/api/sites").send({ ...valpo, name: "Otra vez", lat: -33.0401, lon: -71.6299 }).expect(200);
    expect(again.body.id).toBe(first.body.id);
    expect(again.body.name).toBe("Valparaíso");
    expect((await agent.get("/api/sites")).body).toHaveLength(1);
  });

  it("works without a time zone (browser location)", async () => {
    const { agent } = await signedInAgent();
    const res = await agent.post("/api/sites").send({ name: "Tu ubicación", lat: 40.4168, lon: -3.7038 }).expect(201);
    expect(res.body.timeZone).toBeUndefined();
  });

  it.each([
    ["empty name", { ...valpo, name: "  " }],
    ["long name", { ...valpo, name: "x".repeat(61) }],
    ["latitude out of range", { ...valpo, lat: 91 }],
    ["longitude out of range", { ...valpo, lon: -181 }],
    ["coordinates as text", { ...valpo, lat: "-33" }],
    ["unknown time zone", { ...valpo, timeZone: "Mars/Olympus" }],
  ])("rejects %s with 400", async (_, body) => {
    const { agent } = await signedInAgent();
    await agent.post("/api/sites").send(body).expect(400);
  });

  it(`stops at ${MAX_SITES} places`, async () => {
    const { agent, user } = await signedInAgent();
    await prisma.observingSite.createMany({
      data: Array.from({ length: MAX_SITES }, (_, i) => ({ userId: user.id, name: `Sitio ${i}`, lat: i, lon: i })),
    });
    const res = await agent.post("/api/sites").send(valpo);
    expect(res.status).toBe(409);
  });

  it("keeps each user's places private", async () => {
    const ada = await signedInAgent();
    const bob = await signedInAgent();
    const site = (await ada.agent.post("/api/sites").send(valpo).expect(201)).body;

    expect((await bob.agent.get("/api/sites")).body).toEqual([]);
    // Bob cannot delete Ada's place; the answer does not reveal that it exists.
    await bob.agent.delete(`/api/sites/${site.id}`).expect(204);
    expect((await ada.agent.get("/api/sites")).body).toHaveLength(1);

    await ada.agent.delete(`/api/sites/${site.id}`).expect(204);
    expect((await ada.agent.get("/api/sites")).body).toEqual([]);
  });

  it("goes away with the account", async () => {
    const { agent, user } = await signedInAgent();
    await agent.post("/api/sites").send(valpo).expect(201);
    await prisma.user.delete({ where: { id: user.id } });
    expect(await prisma.observingSite.count()).toBe(0);
  });
});
