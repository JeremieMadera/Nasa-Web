import type { ApiError, Apod, Planet } from "@nasa-explorer/shared";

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
};
