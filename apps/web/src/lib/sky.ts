import type { MoonInterference, MoonPhase, Verdict } from "@nasa-explorer/shared";

const DIRECTIONS = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"] as const;
const SHORT = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] as const;

/** Azimuth (degrees from north, clockwise) -> "noreste". */
export function compass(azimuth: number): (typeof DIRECTIONS)[number] {
  return DIRECTIONS[Math.round((((azimuth % 360) + 360) % 360) / 45) % 8];
}

export function compassShort(azimuth: number): (typeof SHORT)[number] {
  return SHORT[Math.round((((azimuth % 360) + 360) % 360) / 45) % 8];
}

/** How high something is, in words anyone can act on. */
export function altitudeWords(altitude: number): string {
  if (altitude < 20) return "bajo, cerca del horizonte";
  if (altitude < 50) return "a media altura";
  if (altitude < 75) return "alto en el cielo";
  return "casi sobre tu cabeza";
}

export const MOON_PHASE_NAMES: Record<MoonPhase, string> = {
  new: "Luna nueva",
  "waxing-crescent": "Luna creciente",
  "first-quarter": "Cuarto creciente",
  "waxing-gibbous": "Gibosa creciente",
  full: "Luna llena",
  "waning-gibbous": "Gibosa menguante",
  "last-quarter": "Cuarto menguante",
  "waning-crescent": "Luna menguante",
};

export const MOON_INTERFERENCE: Record<MoonInterference, string> = {
  none: "La Luna no molesta: buen momento para estrellas débiles y la Vía Láctea.",
  some: "La Luna ilumina parte de la noche: los planetas se ven igual, las estrellas débiles cuestan más.",
  strong: "La Luna brilla mucho casi toda la noche: ideal para mirarla a ella y a los planetas, no para objetos débiles.",
};

/** Label + symbol for each verdict, so it never depends on color alone. */
export const VERDICTS: Record<Verdict, { label: string; symbol: string; tone: string }> = {
  great: { label: "Excelente", symbol: "★", tone: "bg-teal text-white" },
  good: { label: "Buena", symbol: "✓", tone: "bg-teal text-white" },
  fair: { label: "Regular", symbol: "◐", tone: "bg-mustard text-ink" },
  poor: { label: "Nublado", symbol: "☁", tone: "bg-white text-ink" },
  bright: { label: "Sin oscuridad", symbol: "☀", tone: "bg-white text-ink" },
  unknown: { label: "Sin pronóstico", symbol: "?", tone: "bg-white text-ink" },
};

/** "21:40" in the place's own time zone. */
export function formatTime(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
}

/** "21" for chart axes. */
export function formatHour(iso: string, timeZone: string): string {
  return new Date(iso).toLocaleTimeString("es", { hour: "2-digit", hourCycle: "h23", timeZone });
}

/** "jueves 24" for a YYYY-MM-DD night. */
export function formatNight(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("es", { weekday: "long", day: "numeric", timeZone: "UTC" });
}

/** Magnitude in words: lower is brighter. */
export function brightnessWords(magnitude: number): string {
  if (magnitude <= -3) return "brillantísimo, lo primero que verás";
  if (magnitude <= -1) return "muy brillante";
  if (magnitude <= 1) return "brillante, fácil de ver";
  return "visible, pero menos llamativo";
}
