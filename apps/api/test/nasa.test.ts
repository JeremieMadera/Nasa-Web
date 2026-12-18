import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, json, mockFetch, resetDb } from "./helpers";

beforeEach(resetDb);

const neoFeed = {
  near_earth_objects: {
    "2026-12-18": [
      {
        id: "2",
        name: "(2015 YG)",
        nasa_jpl_url: "https://ssd.jpl.nasa.gov/?sstr=2",
        is_potentially_hazardous_asteroid: false,
        estimated_diameter: { meters: { estimated_diameter_min: 59.4, estimated_diameter_max: 131.2 } },
        close_approach_data: [
          {
            close_approach_date: "2026-12-18",
            close_approach_date_full: "2026-Dec-18 08:55",
            relative_velocity: { kilometers_per_second: "11.8" },
            miss_distance: { kilometers: "19030000", lunar: "49.5" },
            orbiting_body: "Earth",
          },
        ],
      },
    ],
    "2026-12-17": [
      {
        id: "1",
        name: "2004 LY5",
        nasa_jpl_url: "https://ssd.jpl.nasa.gov/?sstr=1",
        is_potentially_hazardous_asteroid: true,
        estimated_diameter: { meters: { estimated_diameter_min: 122.8, estimated_diameter_max: 274.4 } },
        close_approach_data: [
          {
            close_approach_date: "2026-12-17",
            close_approach_date_full: "2026-Dec-17 03:18",
            relative_velocity: { kilometers_per_second: "21.1" },
            miss_distance: { kilometers: "65860000", lunar: "171.2" },
            orbiting_body: "Earth",
          },
        ],
      },
    ],
  },
};

describe("GET /api/neo", () => {
  it("turns NASA's feed into a sorted, typed list and sends our key to NASA only", async () => {
    const fetch = mockFetch(() => json(neoFeed));
    const res = await request(app).get("/api/neo?start=2026-12-17&end=2026-12-18");

    expect(res.status).toBe(200);
    expect(res.body.count).toBe(2);
    expect(res.body.asteroids[0]).toEqual({
      id: "1",
      name: "2004 LY5",
      jplUrl: "https://ssd.jpl.nasa.gov/?sstr=1",
      hazardous: true,
      diameterMinM: 123,
      diameterMaxM: 274,
      approachAt: "2026-12-17T03:18:00Z",
      velocityKmS: 21.1,
      missDistanceKm: 65860000,
      missDistanceLunar: 171.2,
    });
    expect(res.body.asteroids[1].name).toBe("2015 YG"); // brackets removed

    const url: URL = fetch.mock.calls[0][0] instanceof URL ? fetch.mock.calls[0][0] : new URL(String(fetch.mock.calls[0][0]));
    expect(url.host).toBe("api.nasa.gov");
    expect(url.searchParams.get("api_key")).toBe("TEST_KEY");
    expect(JSON.stringify(res.body)).not.toContain("TEST_KEY");
  });

  it("answers repeated requests from the cache", async () => {
    const fetch = mockFetch(() => json(neoFeed));
    await request(app).get("/api/neo?start=2026-12-17&end=2026-12-18").expect(200);
    await request(app).get("/api/neo?start=2026-12-17&end=2026-12-18").expect(200);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["more than 7 days", "start=2026-12-01&end=2026-12-10", /7 days/],
    ["end before start", "start=2026-12-10&end=2026-12-01", /before/],
    ["bad date", "start=2026-13-45", /date/],
  ])("rejects %s with 400 without calling NASA", async (_name, qs, message) => {
    const fetch = mockFetch(() => json(neoFeed));
    const res = await request(app).get(`/api/neo?${qs}`);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(message);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("NASA failures", () => {
  it("NASA quota exhausted -> 429 with a clear message", async () => {
    mockFetch(() => json({ error: { message: "OVER_RATE_LIMIT" } }, 429));
    const res = await request(app).get("/api/neo?start=2026-12-17");
    expect(res.status).toBe(429);
    expect(res.body.message).toMatch(/rate limit/i);
  });

  it("NASA down (503) -> 502, and the failure is not cached", async () => {
    const fetch = mockFetch(() => new Response("upstream connect error", { status: 503 }));
    expect((await request(app).get("/api/apod?date=2026-12-01")).status).toBe(502);
    expect((await request(app).get("/api/apod?date=2026-12-01")).status).toBe(502);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("NASA too slow -> 504", async () => {
    mockFetch(() => {
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    });
    const res = await request(app).get("/api/apod?date=2026-12-01");
    expect(res.status).toBe(504);
  });

  it("network error -> 502", async () => {
    mockFetch(() => {
      throw new TypeError("fetch failed");
    });
    expect((await request(app).get("/api/apod?date=2026-12-01")).status).toBe(502);
  });
});

describe("GET /api/apod", () => {
  it("maps NASA's fields", async () => {
    mockFetch(() =>
      json({ date: "2026-12-01", title: "M31", explanation: "Andromeda", media_type: "image", url: "https://apod.nasa.gov/a.jpg", hdurl: "https://apod.nasa.gov/a-hd.jpg", copyright: " Ada \n" }),
    );
    const res = await request(app).get("/api/apod?date=2026-12-01");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      date: "2026-12-01",
      title: "M31",
      explanation: "Andromeda",
      mediaType: "image",
      url: "https://apod.nasa.gov/a.jpg",
      hdUrl: "https://apod.nasa.gov/a-hd.jpg",
      copyright: "Ada",
    });
  });

  it("rejects dates before the first APOD", async () => {
    expect((await request(app).get("/api/apod?date=1995-01-01")).status).toBe(400);
  });
});
