import { env } from "./env.js";
import { HttpError } from "./http-error.js";

type Params = Record<string, string | number | undefined>;

/** GET a JSON URL with a timeout, mapping failures to HttpErrors. */
export async function getJson<T>(base: string, path: string, params: Params = {}): Promise<T> {
  const url = new URL(path, base);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }

  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    throw new HttpError(timedOut ? 504 : 502, timedOut ? "NASA API timed out" : "Could not reach NASA API");
  }
  if (res.status === 429) {
    throw new HttpError(429, "NASA API rate limit reached. Set a personal NASA_API_KEY (DEMO_KEY allows very few requests).");
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as
      | { msg?: string; error_message?: string; message?: string; error?: { message?: string } }
      | null;
    const message = body?.msg ?? body?.error_message ?? body?.error?.message ?? body?.message ?? `NASA API responded ${res.status}`;
    // 4xx from NASA (bad date, unknown id...) is the caller's problem; everything else is ours.
    throw new HttpError(res.status === 400 || res.status === 404 ? res.status : 502, message);
  }
  return (await res.json()) as T;
}

/** api.nasa.gov endpoints; the API key never leaves the backend. */
export function nasaGet<T>(path: string, params: Params = {}): Promise<T> {
  return getJson<T>("https://api.nasa.gov", path, { ...params, api_key: env.nasaApiKey });
}
