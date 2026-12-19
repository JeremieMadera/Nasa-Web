import { useCallback, useState } from "react";

/** Where the user wants to look from. Only this rounded place is kept, in this browser. */
export interface ChosenPlace {
  name: string;
  lat: number;
  lon: number;
  /** known when it came from the city search */
  timeZone?: string;
}

const KEY = "space-explorer:place";

const round2 = (n: number) => Math.round(n * 100) / 100;

function isPlace(v: unknown): v is ChosenPlace {
  const p = v as ChosenPlace | null;
  return (
    !!p &&
    typeof p.name === "string" &&
    typeof p.lat === "number" && Math.abs(p.lat) <= 90 &&
    typeof p.lon === "number" && Math.abs(p.lon) <= 180 &&
    (p.timeZone === undefined || typeof p.timeZone === "string")
  );
}

export function readPlace(): ChosenPlace | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return isPlace(v) ? v : null;
  } catch {
    return null;
  }
}

/** Remembers `p` (rounded) as the place to show; returns what was stored. */
export function storePlace(p: ChosenPlace): ChosenPlace {
  const rounded = { ...p, lat: round2(p.lat), lon: round2(p.lon) };
  try {
    localStorage.setItem(KEY, JSON.stringify(rounded));
  } catch {
    // private mode or storage full: it just won't be remembered
  }
  return rounded;
}

export function useChosenPlace() {
  const [place, setPlace] = useState<ChosenPlace | null>(readPlace);
  const choose = useCallback((p: ChosenPlace) => setPlace(storePlace(p)), []);
  return [place, choose] as const;
}

/** The browser's own zone: the API's fallback when the weather service is down. */
export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
