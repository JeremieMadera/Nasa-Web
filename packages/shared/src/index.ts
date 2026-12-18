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
