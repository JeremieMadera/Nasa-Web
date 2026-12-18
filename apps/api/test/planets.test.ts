import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./helpers";

describe("GET /api/planets", () => {
  it("returns the eight planets from the Sun outwards", async () => {
    const res = await request(app).get("/api/planets");
    expect(res.status).toBe(200);
    expect(res.body.map((p: { slug: string }) => p.slug)).toEqual(["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]);
  });

  it("finds one by slug (case-insensitive) and 404s otherwise", async () => {
    expect((await request(app).get("/api/planets/MARS")).body.name).toBe("Marte");
    expect((await request(app).get("/api/planets/pluto")).status).toBe(404);
  });
});

describe("app", () => {
  it("unknown routes are a JSON 404", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ status: "error", message: "Route not found" });
  });

  it("sets security headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});
