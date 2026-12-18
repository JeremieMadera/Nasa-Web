import { env } from "./env.js";
import { HttpError } from "./http-error.js";

const BASE_URL = "https://api.nasa.gov";

/** Calls a NASA Open API endpoint. The API key never leaves the backend. */
export async function nasaGet<T>(path: string, params: Record<string, string | undefined> = {}): Promise<T> {
  const url = new URL(path, BASE_URL);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) url.searchParams.set(k, v);
  }
  url.searchParams.set("api_key", env.nasaApiKey);

  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    throw new HttpError(timedOut ? 504 : 502, timedOut ? "NASA API timed out" : "Could not reach NASA API");
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { msg?: string; error?: { message?: string } } | null;
    const message = body?.msg ?? body?.error?.message ?? `NASA API responded ${res.status}`;
    // 4xx from NASA (bad date, etc.) is the caller's problem; everything else is ours.
    throw new HttpError(res.status === 400 || res.status === 404 ? res.status : 502, message);
  }
  return (await res.json()) as T;
}
