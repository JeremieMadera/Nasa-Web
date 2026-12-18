import { describe, expect, it } from "vitest";
import { fmt, formatDate, formatDateTimeUtc, formatPeriodDays, formatRotation, times } from "./format";

// Spanish number format: "." thousands, "," decimals (Intl may use a narrow no-break space in some locales; "es" uses ".")
describe("format", () => {
  it("fmt uses Spanish separators", () => {
    expect(fmt(1529740)).toBe("1.529.740");
    expect(fmt(16.6789, 1)).toBe("16,7");
  });

  it("times compares with Earth", () => {
    expect(times(142984, 12756)).toBe("×11,2");
    expect(times(6792, 12756)).toBe("×0,53");
  });

  it("formatPeriodDays: days under a year, singular 'año'", () => {
    expect(formatPeriodDays(88)).toBe("88 días");
    expect(formatPeriodDays(365.2)).toBe("1 año");
    expect(formatPeriodDays(4331)).toBe("11,9 años");
  });

  it("formatRotation: hours, days and retrograde", () => {
    expect(formatRotation(23.9)).toBe("23,9 h");
    expect(formatRotation(1407.6)).toBe("58,7 días");
    expect(formatRotation(-5832.5)).toBe("243 días (retrógrada)");
  });

  it("dates are shown in UTC whatever the visitor's timezone", () => {
    expect(formatDateTimeUtc("2026-12-17T03:18:00Z")).toBe("17 dic 2026 · 03:18 UTC");
    expect(formatDateTimeUtc("not a date")).toBe("not a date");
    expect(formatDate("2026-12-01")).toBe("1 de diciembre de 2026");
    expect(formatDate("2026-12-01T23:59:00Z")).toBe("1 de diciembre de 2026");
  });
});
