/** Shared types between the API and the web app. */

export interface Apod {
  date: string;
  title: string;
  explanation: string;
  mediaType: "image" | "video" | "other";
  url: string;
  hdUrl?: string;
  thumbnailUrl?: string;
  copyright?: string;
  /** description of the picture for screen readers, when NASA provides a useful one */
  alt?: string;
}

export interface ApiError {
  status: "error";
  message: string;
}

// ---- Solar System ----
export type PlanetType = "ROCKY" | "GAS_GIANT" | "ICE_GIANT";

export interface Planet {
  slug: string;
  order: number;
  name: string;
  type: PlanetType;
  description: string;
  diameterKm: number;
  /** 10^24 kg */
  mass: number;
  /** million km */
  distanceFromSunMkm: number;
  orbitalPeriodDays: number;
  /** negative = retrograde */
  rotationPeriodHours: number;
  moons: number;
  meanTemperatureC: number;
  /** m/s² */
  gravity: number;
  color: string;
}

// ---- Near Earth Objects ----
export interface Asteroid {
  id: string;
  name: string;
  jplUrl: string;
  hazardous: boolean;
  diameterMinM: number;
  diameterMaxM: number;
  approachAt: string;
  velocityKmS: number;
  missDistanceKm: number;
  missDistanceLunar: number;
}

export interface AsteroidFeed {
  start: string;
  end: string;
  count: number;
  asteroids: Asteroid[];
}

// ---- Mars ----
// Source: the raw-image feeds on mars.nasa.gov (the old Mars Rover Photos API was retired).
// Only rovers that publish raw images there: Curiosity (MSL) and Perseverance (Mars 2020).
export const ROVERS = ["curiosity", "perseverance"] as const;
export type Rover = (typeof ROVERS)[number];

export interface MarsCamera {
  code: string;
  name: string;
}

export interface MarsPhoto {
  id: string;
  sol: number;
  /** UTC timestamp when the picture was taken */
  takenAt: string;
  camera: string;
  cameraName: string;
  /** web-sized image */
  imgSrc: string;
  /** largest available image */
  fullSrc: string;
  rover: Rover;
}

export interface MarsPhotoPage {
  rover: Rover;
  sol: number;
  camera?: string;
  page: number;
  total: number;
  hasMore: boolean;
  /** cameras that took pictures this sol, with how many each */
  cameras: (MarsCamera & { count: number })[];
  photos: MarsPhoto[];
}

export interface RoverInfo {
  rover: Rover;
  name: string;
  launchDate: string;
  landingDate: string;
  landingSite: string;
  latestSol: number;
  totalImages: number;
  cameras: MarsCamera[];
}

// ---- Earth ----
export interface EpicImage {
  id: string;
  caption: string;
  date: string;
  imageUrl: string;
  /** small preview (~7 KB) */
  thumbUrl: string;
  lat: number;
  lon: number;
}

export interface EarthEvent {
  id: string;
  title: string;
  category: string;
  categoryTitle: string;
  date: string;
  /** [lon, lat] when the latest geometry is a point */
  coordinates: [number, number] | null;
  sourceUrl?: string;
  closed: boolean;
}

/** A signed-in user as the API returns it (never includes the password hash). */
export interface User {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
}

export const FAVORITE_TYPES = ["APOD", "MARS_PHOTO", "ASTEROID", "PLANET", "EARTH_IMAGE"] as const;
export type FavoriteType = (typeof FAVORITE_TYPES)[number];

/** What the client sends to save something. */
export interface NewFavorite {
  type: FavoriteType;
  /** id in its source: APOD date, rover photo id, NEO id, planet slug, EPIC image name */
  externalId: string;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  /** where to see it in this site, e.g. /astronomia?fecha=2026-12-01 */
  href: string;
}

export interface Favorite extends NewFavorite {
  id: string;
  createdAt: string;
}

// ---- Night sky ("Esta noche") ----
/** A moment seen from the observer: ISO time (UTC) plus where to look. */
export interface SkyPosition {
  at: string;
  /** degrees above the horizon */
  altitude: number;
  /** degrees clockwise from north (0 = N, 90 = E) */
  azimuth: number;
}

export const MOON_PHASES = [
  "new",
  "waxing-crescent",
  "first-quarter",
  "waxing-gibbous",
  "full",
  "waning-gibbous",
  "last-quarter",
  "waning-crescent",
] as const;
export type MoonPhase = (typeof MOON_PHASES)[number];

export interface SunNight {
  /** null when the Sun does not set (or rise) that night: polar day or night */
  set: string | null;
  rise: string | null;
  /** astronomical darkness (Sun 18° below the horizon); null if the sky never gets fully dark */
  darkStart: string | null;
  darkEnd: string | null;
}

export interface MoonNight {
  rise: string | null;
  set: string | null;
  phase: MoonPhase;
  /** fraction of the disc that is lit, 0–1 */
  illumination: number;
}

export interface PlanetVisibility {
  /** same slug as /api/planets */
  slug: string;
  name: string;
  visible: boolean;
  /** first and last moment it is above 10° with the sky dark enough (Sun below -6°) */
  from: string | null;
  to: string | null;
  /** highest point during that window */
  best: SkyPosition | null;
  magnitude: number;
}

export interface IssPass {
  start: SkyPosition;
  peak: SkyPosition;
  end: SkyPosition;
}

/** One hour of the night, used to cross the sky with the weather. */
export interface SkyHour {
  at: string;
  sunAltitude: number;
  moonAltitude: number;
}

export interface NightSky {
  /** local date the night starts on (YYYY-MM-DD) */
  date: string;
  timeZone: string;
  lat: number;
  lon: number;
  sun: SunNight;
  moon: MoonNight;
  planets: PlanetVisibility[];
  /** hourly from local noon to the next local noon */
  hours: SkyHour[];
}

// ---- Tonight: sky + weather ----
export interface CloudHour {
  at: string;
  /** % of the sky covered; null when there is no forecast for that hour */
  cloudCover: number | null;
}

/** great: clear and moonless · good: clear for 2 h or more · fair: some gaps · poor: cloudy · unknown: no forecast · bright: never gets dark */
export type Verdict = "great" | "good" | "fair" | "poor" | "unknown" | "bright";

/** How much the Moon washes out faint objects during the dark hours. */
export type MoonInterference = "none" | "some" | "strong";

export interface ObservingWindow {
  start: string;
  end: string;
  /** average cloud cover in the window, % */
  cloudCover: number;
}

export interface NightOutlook {
  date: string;
  verdict: Verdict;
  window: ObservingWindow | null;
  moonInterference: MoonInterference;
  /** average cloud cover over the dark hours, %; null without forecast */
  cloudCover: number | null;
  moonPhase: MoonPhase;
  issPasses: number;
}

export interface Tonight {
  location: { lat: number; lon: number; timeZone: string };
  sky: NightSky;
  /** aligned with sky.hours */
  clouds: CloudHour[];
  /** null when the ISS orbit could not be fetched */
  iss: IssPass[] | null;
  /** the selected night first, then the next six */
  nights: NightOutlook[];
  /** one sentence, in Spanish: "Buena noche para observar entre las 21 y las 23 h" */
  headline: string;
  sources: { weather: boolean; iss: boolean };
}

export interface Place {
  name: string;
  /** region and country, for telling places with the same name apart */
  region: string;
  country: string;
  lat: number;
  lon: number;
  timeZone: string;
}

export * from "./compare";

/** A saved observing place ("mis lugares de observación"); coordinates rounded to ~1 km. */
export interface ObservingSite {
  id: string;
  name: string;
  lat: number;
  lon: number;
  timeZone?: string;
  createdAt: string;
}

export interface NewObservingSite {
  name: string;
  lat: number;
  lon: number;
  timeZone?: string;
}
