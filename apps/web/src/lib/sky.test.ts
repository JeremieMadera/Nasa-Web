import { describe, expect, it } from "vitest";
import { altitudeWords, brightnessWords, compass, compassShort, formatHour, formatNight, formatTime } from "./sky";

describe("compass", () => {
  it.each([
    [0, "norte"], [22, "norte"], [23, "noreste"], [90, "este"], [180, "sur"], [225, "suroeste"],
    [270, "oeste"], [315, "noroeste"], [337.4, "noroeste"], [337.6, "norte"], [360, "norte"], [-90, "oeste"],
  ] as const)("%f° is %s", (az, name) => {
    expect(compass(az)).toBe(name);
  });

  it("has a short form for tight spaces", () => {
    expect(compassShort(135)).toBe("SE");
    expect(compassShort(300)).toBe("NO");
  });
});

describe("words for numbers", () => {
  it("describes altitude", () => {
    expect(altitudeWords(12)).toMatch(/horizonte/);
    expect(altitudeWords(35)).toBe("a media altura");
    expect(altitudeWords(60)).toBe("alto en el cielo");
    expect(altitudeWords(85)).toMatch(/cabeza/);
  });

  it("describes brightness (lower magnitude is brighter)", () => {
    expect(brightnessWords(-4.5)).toMatch(/brillantísimo/);
    expect(brightnessWords(-2)).toBe("muy brillante");
    expect(brightnessWords(0.5)).toMatch(/fácil/);
    expect(brightnessWords(1.5)).toMatch(/menos llamativo/);
  });
});

describe("time formatting in the place's zone", () => {
  it("uses the place's zone, not the browser's", () => {
    expect(formatTime("2026-12-19T02:45:00Z", "America/Santiago")).toBe("23:45");
    expect(formatTime("2026-12-19T02:45:00Z", "Europe/Madrid")).toBe("03:45");
    expect(formatHour("2026-12-19T03:00:00Z", "America/Santiago")).toBe("00");
  });

  it("names a night by weekday and day", () => {
    expect(formatNight("2026-12-24")).toBe("jueves 24");
  });
});
