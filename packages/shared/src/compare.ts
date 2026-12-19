/**
 * Turns asteroid numbers into comparisons anyone can picture, in plain Spanish.
 * Pure functions (no I/O, no dates), so every threshold is covered by tests.
 */
import type { Asteroid } from "./index";

/** Average Earth–Moon distance, km. */
export const MOON_KM = 384_400;

const nf = (digits: number) => new Intl.NumberFormat("es", { maximumFractionDigits: digits });
const NUMBER_WORDS = ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];

/** 2 -> "dos", 14 -> "14": words read better for small counts. */
export function count(n: number): string {
  return n >= 2 && n <= 10 ? NUMBER_WORDS[n] : nf(0).format(n);
}

/** "a 8 veces la distancia de la Luna", "más cerca que la Luna (a la mitad de su distancia)". */
export function compareDistance(lunar: number): string {
  if (!Number.isFinite(lunar) || lunar < 0) return "a una distancia desconocida";
  if (lunar < 1) {
    const pct = Math.max(1, Math.round(lunar * 100));
    if (pct >= 45 && pct <= 55) return "más cerca que la Luna (a la mitad de su distancia)";
    return `más cerca que la Luna (a un ${pct} % de su distancia)`;
  }
  if (lunar < 1.5) return "más o menos a la distancia de la Luna";
  const times = lunar < 10 ? nf(1).format(Math.round(lunar * 10) / 10) : nf(0).format(Math.round(lunar));
  return `a ${times} veces la distancia de la Luna`;
}

interface Reference {
  meters: number;
  one: string;
  many: string;
}

/** Things people know the size of, smallest first; each about 2–3 times the one before. */
export const SIZE_REFERENCES: readonly Reference[] = [
  { meters: 4.5, one: "un auto", many: "autos" },
  { meters: 12, one: "un bus", many: "buses" },
  { meters: 27, one: "una ballena azul", many: "ballenas azules" },
  { meters: 70, one: "un avión jumbo", many: "aviones jumbo" },
  { meters: 105, one: "una cancha de fútbol", many: "canchas de fútbol" },
  { meters: 330, one: "la Torre Eiffel", many: "Torres Eiffel" },
];

const FIELD = SIZE_REFERENCES[4];

/** "del tamaño de un bus", "como dos canchas de fútbol", "unos 1,6 km: como 15 canchas de fútbol en fila". */
export function compareSize(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return "de tamaño desconocido";
  if (meters >= 1000) {
    const km = Math.round(meters / 100) / 10;
    return `de ${km === 1 ? "" : "unos "}${nf(1).format(km)} km: como ${count(Math.round(meters / FIELD.meters))} ${FIELD.many} en fila`;
  }
  const smallest = SIZE_REFERENCES[0];
  if (meters < smallest.meters * 0.8) return `más pequeño que ${smallest.one}`;

  // The largest reference that is not much bigger than the asteroid.
  const ref = [...SIZE_REFERENCES].reverse().find((r) => r.meters <= meters * 1.25) ?? smallest;
  const ratio = meters / ref.meters;
  if (ratio < 1.25) return `del tamaño de ${ref.one}`;
  if (ratio < 1.6) return `algo más grande que ${ref.one}`;
  return `como ${count(Math.round(ratio))} ${ref.many}`;
}

/** "a 75.600 km/h: iría de la Tierra a la Luna en unas 5 horas". */
export function compareSpeed(kmPerSecond: number): string {
  if (!Number.isFinite(kmPerSecond) || kmPerSecond <= 0) return "a una velocidad desconocida";
  const kmh = Math.round((kmPerSecond * 3600) / 100) * 100;
  const hours = MOON_KM / (kmPerSecond * 3600);
  const trip = hours < 1.5 ? `en ${nf(0).format(Math.round(hours * 60))} minutos` : `en unas ${nf(0).format(Math.round(hours))} horas`;
  return `a ${nf(0).format(kmh)} km/h: iría de la Tierra a la Luna ${trip}`;
}

export type RiskLevel = "calm" | "watched";

export interface RiskExplanation {
  level: RiskLevel;
  title: string;
  text: string;
}

/** Below this size most rocks break up and burn in the atmosphere. */
export const BURNS_UP_METERS = 25;

/** What the "potentially hazardous" label means for this one, without alarm. */
export function explainRisk(a: Pick<Asteroid, "hazardous" | "diameterMinM" | "diameterMaxM" | "missDistanceLunar">): RiskExplanation {
  const size = (a.diameterMinM + a.diameterMaxM) / 2;
  const distance = compareDistance(a.missDistanceLunar);
  if (a.hazardous) {
    return {
      level: "watched",
      title: "Vigilado de cerca, no peligroso hoy",
      text:
        `Está en la lista de “potencialmente peligrosos” porque es grande (más de unos 140 m) y su órbita se acerca a la de la Tierra. ` +
        `Es una etiqueta para seguirlo con atención, no un aviso de choque: en este paso queda ${distance}.`,
    };
  }
  if (size < BURNS_UP_METERS) {
    return {
      level: "calm",
      title: "Sin riesgo",
      text: "Es pequeño: aunque entrara en la atmósfera, una roca así se desintegraría casi por completo antes de llegar al suelo.",
    };
  }
  return {
    level: "calm",
    title: "Sin riesgo",
    text: "Su órbita no se acerca lo suficiente a la de la Tierra como para vigilarlo de forma especial.",
  };
}

export interface AsteroidExplained {
  distance: string;
  size: string;
  speed: string;
  risk: RiskExplanation;
}

/** Everything a card needs, from the middle of the estimated size range. */
export function explainAsteroid(a: Asteroid): AsteroidExplained {
  return {
    distance: compareDistance(a.missDistanceLunar),
    size: compareSize((a.diameterMinM + a.diameterMaxM) / 2),
    speed: compareSpeed(a.velocityKmS),
    risk: explainRisk(a),
  };
}
