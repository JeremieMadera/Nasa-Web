import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { app, json, mockFetch, resetDb } from "./helpers";

beforeEach(resetDb);

const TLE = `ISS (ZARYA)
1 25544U 98067A   26352.54580675  .00003744  00000+0  73773-4 0  9996
2 25544  51.6317 107.6396 0006943 142.0852 218.0627 15.49916203600339`;

/** Open-Meteo's hourly forecast from local midnight 2026-12-18 in Santiago: clear the first night, overcast after. */
function forecastBody() {
  const start = Date.parse("2026-12-18T03:00:00Z") / 1000;
  const time = Array.from({ length: 8 * 24 }, (_, i) => start + i * 3600);
  const firstNightEnds = Date.parse("2026-12-19T15:00:00Z") / 1000;
  return {
    timezone: "America/Santiago",
    hourly: { time, cloud_cover: time.map((t) => (t < firstNightEnds ? 5 : 100)) },
  };
}

type Upstream = { weather?: () => Response; tle?: () => Response; places?: () => Response };

function upstream({ weather, tle, places }: Upstream = {}) {
  return mockFetch((url) => {
    if (url.host === "api.open-meteo.com") return weather ? weather() : json(forecastBody());
    if (url.host === "celestrak.org") return tle ? tle() : new Response(TLE, { status: 200 });
    if (url.host === "geocoding-api.open-meteo.com") return places ? places() : json({});
    throw new Error(`unexpected request to ${url}`);
  });
}

const SANTIAGO = "/api/tonight?lat=-33.4489&lon=-70.6693&date=2026-12-18";

describe("GET /api/tonight", () => {
  it("crosses the sky with the weather and recommends", async () => {
    upstream();
    const res = await request(app).get(SANTIAGO);

    expect(res.status).toBe(200);
    expect(res.body.location).toEqual({ lat: -33.45, lon: -70.67, timeZone: "America/Santiago" });
    expect(res.body.sources).toEqual({ weather: true, iss: true });
    expect(res.body.sky.date).toBe("2026-12-18");
    expect(res.body.sky.planets.find((p: { slug: string }) => p.slug === "saturn").visible).toBe(true);

    expect(res.body.clouds).toHaveLength(24);
    expect(res.body.clouds[10]).toEqual({ at: "2026-12-19T01:00:00.000Z", cloudCover: 5 });

    expect(res.body.nights).toHaveLength(7);
    expect(res.body.nights.map((n: { date: string }) => n.date)).toEqual([
      "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24",
    ]);
    // Clear, but a 69 % Moon is up most of the dark hours: good rather than great.
    expect(res.body.nights[0]).toMatchObject({ verdict: "good", moonInterference: "strong", cloudCover: 5 });
    expect(res.body.nights.slice(1).every((n: { verdict: string }) => n.verdict === "poor")).toBe(true);
    expect(res.body.headline).toMatch(/^Buena noche para observar entre las \d+ y las \d+ h$/);

    expect(res.body.iss.length).toBe(res.body.nights[0].issPasses);
    expect(res.body.iss.length).toBeGreaterThan(0);
  });

  it("sends Open-Meteo rounded coordinates, never the exact ones", async () => {
    const fetch = upstream();
    await request(app).get(SANTIAGO).expect(200);
    const weatherUrl = fetch.mock.calls.map((c) => new URL(String(c[0]))).find((u) => u.host === "api.open-meteo.com")!;
    expect(weatherUrl.searchParams.get("latitude")).toBe("-33.45");
    expect(weatherUrl.searchParams.get("longitude")).toBe("-70.67");
    expect(weatherUrl.searchParams.get("timezone")).toBe("auto");
  });

  it("caches the weather and the ISS orbit", async () => {
    const fetch = upstream();
    await request(app).get(SANTIAGO).expect(200);
    await request(app).get(SANTIAGO).expect(200);
    // Nearby points share the same rounded cache key.
    await request(app).get("/api/tonight?lat=-33.451&lon=-70.669&date=2026-12-18").expect(200);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("still answers without weather when the browser sends its time zone", async () => {
    upstream({ weather: () => json({ reason: "boom" }, 500) });
    const res = await request(app).get(`${SANTIAGO}&tz=America/Santiago`);
    expect(res.status).toBe(200);
    expect(res.body.sources.weather).toBe(false);
    expect(res.body.clouds.every((c: { cloudCover: null }) => c.cloudCover === null)).toBe(true);
    expect(res.body.nights.every((n: { verdict: string }) => n.verdict === "unknown")).toBe(true);
    expect(res.body.headline).toMatch(/no hay pronóstico/);
  });

  it("fails with 502 without weather and without a time zone to fall back on", async () => {
    upstream({ weather: () => json({}, 500) });
    const res = await request(app).get(SANTIAGO);
    expect(res.status).toBe(502);
  });

  it("still answers without the ISS orbit", async () => {
    upstream({ tle: () => new Response("<html>maintenance</html>", { status: 200 }) });
    const res = await request(app).get(SANTIAGO);
    expect(res.status).toBe(200);
    expect(res.body.iss).toBeNull();
    expect(res.body.sources).toEqual({ weather: true, iss: false });
    expect(res.body.nights[0].issPasses).toBe(0);
  });

  it.each([
    ["missing coordinates", "/api/tonight"],
    ["latitude out of range", "/api/tonight?lat=91&lon=0"],
    ["longitude out of range", "/api/tonight?lat=0&lon=181"],
    ["bad date", "/api/tonight?lat=0&lon=0&date=2026-13-01"],
    ["date out of range", "/api/tonight?lat=0&lon=0&date=1850-01-01"],
    ["unknown time zone", "/api/tonight?lat=0&lon=0&tz=Mars/Olympus"],
  ])("rejects %s with 400", async (_, url) => {
    const fetch = upstream();
    const res = await request(app).get(url);
    expect(res.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("GET /api/places", () => {
  it("returns matching cities with coordinates and time zone", async () => {
    const fetch = upstream({
      places: () =>
        json({
          results: [
            { name: "Valparaíso", latitude: -33.036, longitude: -71.62963, timezone: "America/Santiago", country: "Chile", admin1: "Región de Valparaíso" },
            { name: "Nowhere", latitude: 0, longitude: 0 }, // no time zone: useless here
          ],
        }),
    });
    const res = await request(app).get("/api/places?q=Valpara");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { name: "Valparaíso", region: "Región de Valparaíso", country: "Chile", lat: -33.036, lon: -71.62963, timeZone: "America/Santiago" },
    ]);
    const url = new URL(String(fetch.mock.calls[0][0]));
    expect(url.searchParams.get("language")).toBe("es");
  });

  it("returns an empty list when nothing matches", async () => {
    upstream();
    const res = await request(app).get("/api/places?q=zzzzzz");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("needs at least two characters", async () => {
    upstream();
    await request(app).get("/api/places?q=a").expect(400);
    await request(app).get("/api/places").expect(400);
  });
});
