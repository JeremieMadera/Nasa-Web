import type { ApiError, Apod, AsteroidFeed, EarthEvent, EpicImage, Favorite, FavoriteType, MarsPhotoPage, NewFavorite, NewObservingSite, ObservingSite, Place, Planet, Rover, RoverInfo, Tonight, User } from "@nasa-explorer/shared";

/** An error response from our API; status lets the UI pick its own wording. */
export class ApiRequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, init);
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiRequestError(res.status, (body as ApiError | null)?.message ?? `Error ${res.status}`);
  }
  return body as T;
}

const get = <T,>(path: string, signal?: AbortSignal) => request<T>(path, { signal });
const send = <T,>(method: "POST" | "DELETE", path: string, body?: unknown) =>
  request<T>(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export const auth = {
  me: (signal?: AbortSignal) => get<{ user: User }>("/api/auth/me", signal),
  login: (email: string, password: string) => send<{ user: User }>("POST", "/api/auth/login", { email, password }),
  register: (email: string, password: string, name?: string) =>
    send<{ user: User }>("POST", "/api/auth/register", { email, password, name }),
  logout: () => send<void>("POST", "/api/auth/logout"),
};

export const favorites = {
  list: (signal?: AbortSignal) => get<Favorite[]>("/api/favorites", signal),
  add: (f: NewFavorite) => send<Favorite>("POST", "/api/favorites", f),
  remove: (type: FavoriteType, externalId: string) =>
    send<void>("DELETE", `/api/favorites/${type}/${encodeURIComponent(externalId)}`),
};

export const sites = {
  list: (signal?: AbortSignal) => get<ObservingSite[]>("/api/sites", signal),
  add: (s: NewObservingSite) => send<ObservingSite>("POST", "/api/sites", s),
  remove: (id: string) => send<void>("DELETE", `/api/sites/${encodeURIComponent(id)}`),
};

export const api = {
  apod: (date?: string, signal?: AbortSignal) =>
    get<Apod>(`/api/apod${date ? `?date=${date}` : ""}`, signal),
  apodRange: (start: string, end: string, signal?: AbortSignal) =>
    get<Apod[]>(`/api/apod/range?start=${start}&end=${end}`, signal),
  planets: (signal?: AbortSignal) => get<Planet[]>("/api/planets", signal),
  neo: (start: string, end: string, signal?: AbortSignal) => get<AsteroidFeed>(`/api/neo?start=${start}&end=${end}`, signal),
  epic: (date?: string, signal?: AbortSignal) => get<EpicImage[]>(`/api/earth/epic${date ? `?date=${date}` : ""}`, signal),
  earthEvents: (days: number, signal?: AbortSignal) => get<EarthEvent[]>(`/api/earth/events?days=${days}&limit=200`, signal),
  tonight: (q: { lat: number; lon: number; date?: string; tz?: string }, signal?: AbortSignal) => {
    const params = new URLSearchParams({ lat: String(q.lat), lon: String(q.lon) });
    if (q.date) params.set("date", q.date);
    if (q.tz) params.set("tz", q.tz);
    return get<Tonight>(`/api/tonight?${params}`, signal);
  },
  places: (query: string, signal?: AbortSignal) => get<Place[]>(`/api/places?q=${encodeURIComponent(query)}`, signal),
  marsRovers: (signal?: AbortSignal) => get<RoverInfo[]>("/api/mars/rovers", signal),
  marsPhotos: (q: { rover: Rover; sol?: number; camera?: string; page?: number }, signal?: AbortSignal) => {
    const params = new URLSearchParams({ rover: q.rover });
    if (q.sol !== undefined) params.set("sol", String(q.sol));
    if (q.camera) params.set("camera", q.camera);
    if (q.page && q.page > 1) params.set("page", String(q.page));
    return get<MarsPhotoPage>(`/api/mars/photos?${params}`, signal);
  },
};
