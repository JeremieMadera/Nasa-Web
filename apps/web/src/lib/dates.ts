export const FIRST_APOD = "1995-06-16";

/** Today's date as APOD sees it (US Eastern), YYYY-MM-DD. */
export const apodToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatLong(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("es", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
}

/** 17.12.2026, as in the design's badge */
export const formatDots = (date: string) => date.split("-").reverse().join(".");
