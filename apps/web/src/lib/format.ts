const nf = (max = 0) => new Intl.NumberFormat("es", { maximumFractionDigits: max });

export const fmt = (n: number, decimals = 0) => nf(decimals).format(n);

/** "×11,2" relative to Earth */
export const times = (value: number, earth: number) => `×${fmt(value / earth, value / earth < 10 ? 2 : 1)}`;

export function formatPeriodDays(days: number): string {
  if (days < 365) return `${fmt(days, 1)} días`;
  const years = fmt(days / 365.25, 1);
  return `${years} ${years === "1" ? "año" : "años"}`;
}

export function formatRotation(hours: number): string {
  const abs = Math.abs(hours);
  const text = abs >= 48 ? `${fmt(abs / 24, 1)} días` : `${fmt(abs, 1)} h`;
  return hours < 0 ? `${text} (retrógrada)` : text;
}

export const PLANET_TYPE: Record<string, string> = {
  ROCKY: "Rocoso",
  GAS_GIANT: "Gigante gaseoso",
  ICE_GIANT: "Gigante helado",
};

export function formatDateTimeUtc(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })} · ${d.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`;
}

export const formatDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
