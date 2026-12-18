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
export const ROVERS = ["curiosity", "perseverance", "opportunity", "spirit"] as const;
export type Rover = (typeof ROVERS)[number];

export interface MarsPhoto {
  id: number;
  sol: number;
  earthDate: string;
  camera: string;
  cameraName: string;
  imgSrc: string;
  rover: string;
}

export interface RoverManifest {
  name: string;
  status: string;
  launchDate: string;
  landingDate: string;
  maxSol: number;
  maxDate: string;
  totalPhotos: number;
  cameras: string[];
  /** most recent sols with photos, newest first */
  recentSols: { sol: number; earthDate: string; totalPhotos: number; cameras: string[] }[];
}

// ---- Earth ----
export interface EpicImage {
  id: string;
  caption: string;
  date: string;
  imageUrl: string;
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
