import type { ApiError, Apod, AsteroidFeed, EarthEvent, EpicImage, MarsPhotoPage, Planet, Rover, RoverInfo } from "@nasa-explorer/shared";

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((body as ApiError | null)?.message ?? `Error ${res.status}`);
  }
  return body as T;
}

export const api = {
  apod: (date?: string, signal?: AbortSignal) =>
    get<Apod>(`/api/apod${date ? `?date=${date}` : ""}`, signal),
  apodRange: (start: string, end: string, signal?: AbortSignal) =>
    get<Apod[]>(`/api/apod/range?start=${start}&end=${end}`, signal),
  planets: (signal?: AbortSignal) => get<Planet[]>("/api/planets", signal),
  neo: (start: string, end: string, signal?: AbortSignal) => get<AsteroidFeed>(`/api/neo?start=${start}&end=${end}`, signal),
  epic: (date?: string, signal?: AbortSignal) => get<EpicImage[]>(`/api/earth/epic${date ? `?date=${date}` : ""}`, signal),
  earthEvents: (days: number, signal?: AbortSignal) => get<EarthEvent[]>(`/api/earth/events?days=${days}&limit=200`, signal),
  marsRovers: (signal?: AbortSignal) => get<RoverInfo[]>("/api/mars/rovers", signal),
  marsPhotos: (q: { rover: Rover; sol?: number; camera?: string; page?: number }, signal?: AbortSignal) => {
    const params = new URLSearchParams({ rover: q.rover });
    if (q.sol !== undefined) params.set("sol", String(q.sol));
    if (q.camera) params.set("camera", q.camera);
    if (q.page && q.page > 1) params.set("page", String(q.page));
    return get<MarsPhotoPage>(`/api/mars/photos?${params}`, signal);
  },
};
