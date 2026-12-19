import { describe, expect, it } from "vitest";
import { addDays, isValidTimeZone, localDate, localNoon, tzOffsetMinutes } from "../src/sky/time";
import { moonPhaseName, nightSky } from "../src/sky/night";
import { issPasses, parseTle } from "../src/sky/iss";

const SANTIAGO = { lat: -33.45, lon: -70.67, tz: "America/Santiago" };
const minutes = (iso: string | null) => (iso ? Date.parse(iso) / 60_000 : NaN);
const near = (iso: string | null, expected: string, toleranceMin = 3) =>
  expect(Math.abs(minutes(iso) - minutes(expected))).toBeLessThanOrEqual(toleranceMin);

describe("time helpers", () => {
  it("knows the UTC offset, daylight saving included", () => {
    expect(tzOffsetMinutes("America/Santiago", new Date("2026-12-18T12:00:00Z"))).toBe(-180);
    expect(tzOffsetMinutes("America/Santiago", new Date("2026-07-01T12:00:00Z"))).toBe(-240);
    expect(tzOffsetMinutes("Asia/Kolkata", new Date("2026-12-18T12:00:00Z"))).toBe(330);
  });

  it("finds local noon, the start of an observing night", () => {
    expect(localNoon("2026-12-18", "America/Santiago").toISOString()).toBe("2026-12-18T15:00:00.000Z");
    expect(localNoon("2026-12-18", "Europe/Madrid").toISOString()).toBe("2026-12-18T11:00:00.000Z");
  });

  it("validates zones and does calendar arithmetic", () => {
    expect(isValidTimeZone("America/Mexico_City")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus_Mons")).toBe(false);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(localDate(new Date("2026-12-19T02:00:00Z"), "America/Santiago")).toBe("2026-12-18");
  });
});

describe("moonPhaseName", () => {
  it.each([
    [0, "new"], [10, "new"], [350, "new"], [45, "waxing-crescent"], [90, "first-quarter"],
    [135, "waxing-gibbous"], [180, "full"], [225, "waning-gibbous"], [270, "last-quarter"], [315, "waning-crescent"],
  ] as const)("%i° is %s", (angle, name) => {
    expect(moonPhaseName(angle)).toBe(name);
  });
});

describe("nightSky", () => {
  // Reference: Santiago de Chile, night of 2026-12-18 (sunset ≈ 20:51, sunrise ≈ 06:29 local, UTC-3).
  const night = nightSky(SANTIAGO.lat, SANTIAGO.lon, "2026-12-18", SANTIAGO.tz);

  it("gets sunset, sunrise and full darkness in order", () => {
    near(night.sun.set, "2026-12-18T23:51:00Z");
    near(night.sun.rise, "2026-12-19T09:29:00Z");
    expect(minutes(night.sun.darkStart)).toBeGreaterThan(minutes(night.sun.set));
    expect(minutes(night.sun.darkEnd)).toBeGreaterThan(minutes(night.sun.darkStart));
    expect(minutes(night.sun.rise)).toBeGreaterThan(minutes(night.sun.darkEnd));
  });

  it("describes the Moon", () => {
    expect(night.moon.phase).toBe("waxing-gibbous");
    expect(night.moon.illumination).toBeGreaterThan(0.5);
    expect(night.moon.illumination).toBeLessThan(0.8);
  });

  it("lists the five naked-eye planets, with where and when to look", () => {
    expect(night.planets.map((p) => p.slug)).toEqual(["mercury", "venus", "mars", "jupiter", "saturn"]);
    const saturn = night.planets.find((p) => p.slug === "saturn")!;
    expect(saturn.visible).toBe(true);
    // Saturn is high in the west-northwest after dusk.
    expect(saturn.best!.altitude).toBeGreaterThan(40);
    expect(saturn.best!.azimuth).toBeGreaterThan(290);
    for (const p of night.planets.filter((p) => p.visible)) {
      expect(p.best!.altitude).toBeGreaterThanOrEqual(10);
      expect(minutes(p.from)).toBeLessThanOrEqual(minutes(p.best!.at));
      expect(minutes(p.best!.at)).toBeLessThanOrEqual(minutes(p.to));
    }
    const mercury = night.planets.find((p) => p.slug === "mercury")!;
    expect(mercury).toMatchObject({ visible: false, from: null, to: null, best: null });
  });

  it("gives 24 hourly samples from local noon", () => {
    expect(night.hours).toHaveLength(24);
    expect(night.hours[0].at).toBe("2026-12-18T15:00:00.000Z");
    expect(night.hours[0].sunAltitude).toBeGreaterThan(60); // midsummer noon
    expect(Math.min(...night.hours.map((h) => h.sunAltitude))).toBeLessThan(-30);
  });

  it("handles the midnight sun: no sunset, no darkness, no planets", () => {
    const tromso = nightSky(69.65, 18.96, "2026-06-21", "Europe/Oslo");
    expect(tromso.sun).toEqual({ set: null, rise: null, darkStart: null, darkEnd: null });
    expect(tromso.planets.every((p) => !p.visible)).toBe(true);
  });

  it("handles a night that never gets fully dark", () => {
    const london = nightSky(51.5, -0.12, "2026-06-21", "Europe/London");
    expect(london.sun.set).not.toBeNull();
    expect(london.sun.darkStart).toBeNull();
  });
});

describe("issPasses", () => {
  // CelesTrak elements for the ISS, epoch 2026-12-18 13:06 UTC.
  const tle = parseTle(`ISS (ZARYA)
1 25544U 98067A   26352.54580675  .00003744  00000+0  73773-4 0  9996
2 25544  51.6317 107.6396 0006943 142.0852 218.0627 15.49916203600339`);

  it("reads CelesTrak's text format and rejects anything else", () => {
    expect(tle.line1.startsWith("1 25544U")).toBe(true);
    expect(tle.line2.startsWith("2 25544")).toBe(true);
    expect(() => parseTle("<html>error</html>")).toThrow();
  });

  it("finds the visible passes over Santiago, in the dark and above 10°", () => {
    const from = new Date("2026-12-18T15:00:00Z");
    const to = new Date("2026-12-21T15:00:00Z");
    const passes = issPasses(tle, SANTIAGO.lat, SANTIAGO.lon, from, to);

    expect(passes.length).toBeGreaterThan(0);
    // First one: 2026-12-18 ≈ 23:45 local, low in the south.
    near(passes[0].start.at, "2026-12-19T02:45:00Z", 2);
    expect(passes[0].start.azimuth).toBeGreaterThan(135);
    expect(passes[0].start.azimuth).toBeLessThan(225);

    for (const p of passes) {
      expect(minutes(p.start.at)).toBeLessThanOrEqual(minutes(p.peak.at));
      expect(minutes(p.peak.at)).toBeLessThanOrEqual(minutes(p.end.at));
      expect(p.peak.altitude).toBeGreaterThanOrEqual(10);
      // Never during daylight: local time between 19:00 and 07:00.
      const hour = Number(new Date(p.peak.at).toLocaleString("en-US", { timeZone: SANTIAGO.tz, hour: "numeric", hourCycle: "h23" }));
      expect(hour >= 19 || hour < 7).toBe(true);
    }
  });

  it("finds nothing in daylight", () => {
    expect(issPasses(tle, SANTIAGO.lat, SANTIAGO.lon, new Date("2026-12-18T15:00:00Z"), new Date("2026-12-18T21:00:00Z"))).toEqual([]);
  });
});
