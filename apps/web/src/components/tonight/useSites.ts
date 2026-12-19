import { useCallback, useEffect, useState } from "react";
import type { NewObservingSite, ObservingSite } from "@nasa-explorer/shared";
import { useAuth } from "../../auth/AuthProvider";
import { sites as api } from "../../lib/api";

/** The signed-in user's saved observing places. Empty (and no request) when signed out. */
export function useSites() {
  const { user } = useAuth();
  const [items, setItems] = useState<ObservingSite[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setItems(undefined);
    setError(null);
    if (!user) return;
    const ctrl = new AbortController();
    api
      .list(ctrl.signal)
      .then(setItems)
      .catch(() => !ctrl.signal.aborted && setError("No se pudieron cargar tus lugares."));
    return () => ctrl.abort();
  }, [user, attempt]);

  const add = useCallback(async (s: NewObservingSite) => {
    const saved = await api.add(s);
    setItems((list) => (list?.some((x) => x.id === saved.id) ? list : [...(list ?? []), saved]));
    return saved;
  }, []);

  const remove = useCallback(async (id: string) => {
    await api.remove(id);
    setItems((list) => list?.filter((x) => x.id !== id));
  }, []);

  const reload = useCallback(() => setAttempt((a) => a + 1), []);
  return { signedIn: !!user, items, error, add, remove, reload };
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Same spot once rounded to ~1 km, the way the API stores it. */
export const samePlace = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
  round2(a.lat) === round2(b.lat) && round2(a.lon) === round2(b.lon);
