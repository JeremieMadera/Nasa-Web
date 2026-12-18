import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@nasa-explorer/shared";
import { ApiRequestError, auth } from "../lib/api";

interface AuthState {
  /** undefined while the session is being checked */
  user: User | null | undefined;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, password: string, name?: string) => Promise<User>;
  /** beforeClear runs once the server ended the session, before the user is cleared
   *  (e.g. leave a protected page first, so it does not bounce to /entrar). */
  logout: (opts?: { beforeClear?: () => void }) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    const ctrl = new AbortController();
    auth
      .me(ctrl.signal)
      .then((r) => setUser(r.user))
      .catch((e) => {
        if (!ctrl.signal.aborted) setUser(null);
        if (!(e instanceof ApiRequestError) && !ctrl.signal.aborted) console.warn("No se pudo comprobar la sesión", e);
      });
    return () => ctrl.abort();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { user } = await auth.login(email, password);
    setUser(user);
    return user;
  }, []);
  const register = useCallback(async (email: string, password: string, name?: string) => {
    const { user } = await auth.register(email, password, name);
    setUser(user);
    return user;
  }, []);
  const logout = useCallback(async (opts?: { beforeClear?: () => void }) => {
    await auth.logout();
    opts?.beforeClear?.();
    // React Router navigates inside a transition; clearing the user in the same kind of
    // update makes React apply both together instead of rendering the page user-less first.
    startTransition(() => setUser(null));
  }, []);

  const value = useMemo(() => ({ user, login, register, logout }), [user, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
