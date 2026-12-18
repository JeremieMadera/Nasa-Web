import { afterEach, describe, expect, it, vi } from "vitest";
import { addDays, apodToday, formatDots } from "./dates";

afterEach(() => vi.useRealTimers());

describe("dates", () => {
  it("addDays crosses months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addDays("2026-12-17", -7)).toBe("2026-12-10");
  });

  it("apodToday follows US Eastern time, not UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-18T03:00:00Z")); // still the 17th in New York
    expect(apodToday()).toBe("2026-12-17");
    vi.setSystemTime(new Date("2026-12-18T06:00:00Z"));
    expect(apodToday()).toBe("2026-12-18");
  });

  it("formatDots", () => {
    expect(formatDots("2026-12-17")).toBe("17.12.2026");
  });
});
