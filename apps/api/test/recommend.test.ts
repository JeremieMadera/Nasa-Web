import { describe, expect, it } from "vitest";
import type { NightOutlook } from "@nasa-explorer/shared";
import { assessNight, headline, moonInterference, type NightInput } from "../src/sky/recommend";

const TZ = "America/Santiago"; // UTC-3 in December

/**
 * A night from 18:00 to 06:00 local (21:00Z to 09:00Z), dark (Sun ≤ -12°) from 21:00 to 04:00 local.
 * `clouds` gives the cloud cover for each of those 12 hours.
 */
function night(clouds: (number | null)[], opts: { moonUp?: boolean; illumination?: number; date?: string } = {}): NightInput {
  const sun = [5, -2, -8, -13, -20, -27, -30, -30, -27, -20, -13, -5];
  return {
    date: opts.date ?? "2026-12-18",
    hours: clouds.map((cloudCover, i) => ({
      at: new Date(Date.parse("2026-12-18T21:00:00Z") + i * 3_600_000).toISOString(),
      sunAltitude: sun[i],
      moonAltitude: opts.moonUp ? 40 : -20,
      cloudCover,
    })),
    moonIllumination: opts.illumination ?? 0.05,
    moonPhase: "new",
    issPasses: 0,
  };
}

const clear = Array(12).fill(5);
const overcast = Array(12).fill(95);

describe("assessNight", () => {
  it("clear and moonless: great, the window spans all the dark hours", () => {
    const n = assessNight(night(clear));
    expect(n.verdict).toBe("great");
    expect(n.window).toEqual({ start: "2026-12-19T00:00:00.000Z", end: "2026-12-19T08:00:00.000Z", cloudCover: 5 });
    expect(n.cloudCover).toBe(5);
  });

  it("clear but with a bright Moon up all night: good, not great", () => {
    const n = assessNight(night(clear, { moonUp: true, illumination: 0.95 }));
    expect(n.verdict).toBe("good");
    expect(n.moonInterference).toBe("strong");
  });

  it("overcast: poor, no window", () => {
    expect(assessNight(night(overcast))).toMatchObject({ verdict: "poor", window: null, cloudCover: 95 });
  });

  it("picks the longest clear stretch, ignoring clear daylight hours", () => {
    //          18 19 20 | 21  22  23  00  01  02  03  04 | 05
    const mixed = [0, 0, 0, 0, 80, 20, 10, 90, 15, 15, 80, 0];
    const n = assessNight(night(mixed));
    expect(n.verdict).toBe("great");
    // 23:00–01:00 and 01:00–03:00 local are both 2 h long: the earliest wins.
    expect(n.window!.start).toBe("2026-12-19T02:00:00.000Z");
    expect(n.window!.end).toBe("2026-12-19T04:00:00.000Z");
    expect(n.window!.cloudCover).toBe(15);
  });

  it("a single clear hour is only fair", () => {
    const one = [...overcast];
    one[5] = 10;
    expect(assessNight(night(one))).toMatchObject({ verdict: "fair", window: { start: "2026-12-19T02:00:00.000Z" } });
  });

  it("partly cloudy all night is fair, with the gaps as the window", () => {
    const patchy = Array(12).fill(50);
    expect(assessNight(night(patchy))).toMatchObject({ verdict: "fair", cloudCover: 50, window: { cloudCover: 50 } });
  });

  it("treats the 30 % and 60 % limits as inclusive", () => {
    expect(assessNight(night(Array(12).fill(30))).verdict).toBe("great");
    expect(assessNight(night(Array(12).fill(60))).verdict).toBe("fair");
    expect(assessNight(night(Array(12).fill(61))).verdict).toBe("poor");
  });

  it("without a forecast for the dark hours it says so instead of guessing", () => {
    const partial = [...clear];
    partial[7] = null;
    expect(assessNight(night(partial))).toMatchObject({ verdict: "unknown", window: null, cloudCover: null });
    // A missing value in daylight does not matter.
    const daylightGap = [...clear];
    daylightGap[0] = null;
    expect(assessNight(night(daylightGap)).verdict).toBe("great");
  });

  it("a night that never gets dark is 'bright'", () => {
    const input = night(clear);
    input.hours = input.hours.map((h) => ({ ...h, sunAltitude: Math.max(h.sunAltitude, -8) }));
    expect(assessNight(input)).toMatchObject({ verdict: "bright", window: null });
  });
});

describe("moonInterference", () => {
  const dark = (up: number, total = 4) =>
    Array.from({ length: total }, (_, i) => ({ at: "", sunAltitude: -20, moonAltitude: i < up ? 30 : -10, cloudCover: 0 }));

  it("none when the Moon is thin or below the horizon", () => {
    expect(moonInterference(dark(4), 0.1)).toBe("none");
    expect(moonInterference(dark(0), 1)).toBe("none");
  });
  it("strong when it is bright and up most of the night", () => {
    expect(moonInterference(dark(2), 0.6)).toBe("strong");
  });
  it("some in between", () => {
    expect(moonInterference(dark(1), 0.9)).toBe("some");
    expect(moonInterference(dark(4), 0.4)).toBe("some");
  });
});

describe("headline", () => {
  const outlook = (verdict: NightOutlook["verdict"], date: string, window?: [string, string]): NightOutlook => ({
    date,
    verdict,
    window: window ? { start: window[0], end: window[1], cloudCover: 10 } : null,
    moonInterference: "none",
    cloudCover: 10,
    moonPhase: "new",
    issPasses: 0,
  });
  const days = ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"]; // Fri, Sat, Sun, Mon

  it("says when to look on a good night, in local hours", () => {
    const n = outlook("good", days[0], ["2026-12-19T00:00:00Z", "2026-12-19T02:00:00Z"]);
    expect(headline([n], TZ)).toBe("Buena noche para observar entre las 21 y las 23 h");
    expect(headline([{ ...n, verdict: "great" }], TZ)).toBe("Excelente noche para observar entre las 21 y las 23 h");
  });

  it("writes midnight as 00", () => {
    const n = outlook("good", days[0], ["2026-12-19T01:00:00Z", "2026-12-19T03:00:00Z"]);
    expect(headline([n], TZ)).toBe("Buena noche para observar entre las 22 y las 00 h");
  });

  it("points to the next good night when tonight is cloudy", () => {
    expect(headline([outlook("poor", days[0]), outlook("good", days[1])], TZ)).toBe("Nublado, mejor mañana");
    expect(headline([outlook("poor", days[0]), outlook("poor", days[1]), outlook("great", days[2])], TZ)).toBe(
      "Nublado, mejor el domingo",
    );
    expect(headline([outlook("poor", days[0]), outlook("fair", days[1])], TZ)).toBe(
      "Nublado esta noche, y los próximos días no pintan mejor",
    );
  });

  it("on a fair night gives the gaps and, if there is one, a better night", () => {
    const fair = outlook("fair", days[0], ["2026-12-19T02:00:00Z", "2026-12-19T03:00:00Z"]);
    expect(headline([fair, outlook("poor", days[1])], TZ)).toBe("Noche regular: hay claros entre las 23 y las 00 h");
    expect(headline([fair, outlook("poor", days[1]), outlook("poor", days[2]), outlook("good", days[3])], TZ)).toBe(
      "Noche regular: hay claros entre las 23 y las 00 h; mejor el lunes",
    );
  });

  it("explains bright nights and missing forecasts", () => {
    expect(headline([outlook("bright", days[0])], TZ)).toMatch(/no llega a oscurecer/);
    expect(headline([outlook("unknown", days[0])], TZ)).toMatch(/no hay pronóstico/);
  });
});
