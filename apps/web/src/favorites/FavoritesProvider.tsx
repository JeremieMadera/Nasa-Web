import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Favorite, FavoriteType, NewFavorite } from "@nasa-explorer/shared";
import { useAuth } from "../auth/AuthProvider";
import { favorites as api } from "../lib/api";

interface FavoritesState {
  /** undefined while loading (or signed out) */
  items: Favorite[] | undefined;
  error: string | null;
  isSaved: (type: FavoriteType, externalId: string) => boolean;
  /** Saves or removes it; the change shows at once and is undone if the server fails. */
  toggle: (item: NewFavorite) => Promise<void>;
  remove: (type: FavoriteType, externalId: string) => Promise<void>;
  reload: () => void;
}

const Ctx = createContext<FavoritesState | null>(null);
const key = (type: FavoriteType, externalId: string) => `${type}:${externalId}`;

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<Favorite[] | undefined>(undefined);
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
      .catch(() => !ctrl.signal.aborted && setError("No se pudieron cargar tus favoritos."));
    return () => ctrl.abort();
  }, [user, attempt]);

  const saved = useMemo(() => new Set((items ?? []).map((f) => key(f.type, f.externalId))), [items]);
  const isSaved = useCallback((type: FavoriteType, id: string) => saved.has(key(type, id)), [saved]);

  const remove = useCallback(async (type: FavoriteType, externalId: string) => {
    let before: Favorite[] | undefined;
    setItems((list) => {
      before = list;
      return list?.filter((f) => key(f.type, f.externalId) !== key(type, externalId));
    });
    try {
      await api.remove(type, externalId);
    } catch (e) {
      setItems(before);
      throw e;
    }
  }, []);

  const toggle = useCallback(
    async (item: NewFavorite) => {
      if (saved.has(key(item.type, item.externalId))) return remove(item.type, item.externalId);
      const temp: Favorite = { ...item, id: `pending:${key(item.type, item.externalId)}`, createdAt: new Date().toISOString() };
      setItems((list) => [temp, ...(list ?? [])]);
      try {
        const created = await api.add(item);
        setItems((list) => list?.map((f) => (f.id === temp.id ? created : f)));
      } catch (e) {
        setItems((list) => list?.filter((f) => f.id !== temp.id));
        throw e;
      }
    },
    [saved, remove],
  );

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const value = useMemo(() => ({ items, error, isSaved, toggle, remove, reload }), [items, error, isSaved, toggle, remove, reload]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFavorites(): FavoritesState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useFavorites must be used inside <FavoritesProvider>");
  return ctx;
}
