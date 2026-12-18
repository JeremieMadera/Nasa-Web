import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { vi } from "vitest";
import { AuthProvider } from "../auth/AuthProvider";
import { FavoritesProvider } from "../favorites/FavoritesProvider";

type Handler = (body: unknown, init: RequestInit) => { status: number; body?: unknown };
/** "METHOD /path" (query ignored) -> handler. Unlisted requests fail the test loudly. */
export type Routes = Record<string, Handler>;

export function mockApi(routes: Routes) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  const fetch = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(input.toString(), "http://localhost");
    const method = (init.method ?? "GET").toUpperCase();
    const body = typeof init.body === "string" ? JSON.parse(init.body) : undefined;
    calls.push({ method, path: url.pathname + url.search, body });
    const handler = routes[`${method} ${url.pathname}`];
    if (!handler) throw new Error(`Unexpected request: ${method} ${url.pathname}`);
    const res = handler(body, init);
    return new Response(res.body === undefined ? null : JSON.stringify(res.body), {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetch);
  return { fetch, calls };
}

export const signedOut: Routes = { "GET /api/auth/me": () => ({ status: 401, body: { status: "error", message: "Not signed in" } }) };
export const ADA = { id: "u1", email: "ada@test.dev", name: "Ada", createdAt: "2026-12-01T10:00:00.000Z" };
export const signedIn: Routes = { "GET /api/auth/me": () => ({ status: 200, body: { user: ADA } }) };

function LocationProbe() {
  const l = useLocation();
  return <output data-testid="location">{l.pathname + l.search}</output>;
}

/** Renders `ui` at `path` inside the real auth + favorites providers and a router. */
export function renderApp(ui: ReactElement, { path = "/", routePath = "*" } = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <FavoritesProvider>
          <Routes>
            <Route path={routePath} element={ui} />
            {routePath !== "/entrar" && <Route path="/entrar" element={<p>Página de entrar</p>} />}
            <Route path="/cuenta" element={<p>Página de la cuenta</p>} />
          </Routes>
          <LocationProbe />
        </FavoritesProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}
