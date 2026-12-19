import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Asteroid } from "@nasa-explorer/shared";
import { mockApi, renderApp, signedIn, signedOut } from "../test/utils";
import { expectNoA11yViolations } from "../test/axe";
import { AsteroidsPage, featured } from "./AsteroidsPage";

const rock = (id: string, lunar: number, extra: Partial<Asteroid> = {}): Asteroid => ({
  id, name: `Roca ${id}`, jplUrl: `https://ssd.jpl.nasa.gov/?sstr=${id}`, hazardous: false,
  diameterMinM: 10, diameterMaxM: 20, approachAt: "2026-12-19T00:36:00Z",
  velocityKmS: 10.4, missDistanceKm: lunar * 384_400, missDistanceLunar: lunar, ...extra,
});

describe("featured", () => {
  it("takes the six closest and adds any watched one further away, nearest first", () => {
    const list = [rock("far", 150, { hazardous: true }), ...[9, 3, 7, 1, 5, 2, 8, 4].map((d) => rock(`r${d}`, d))];
    expect(featured(list).map((a) => a.id)).toEqual(["r1", "r2", "r3", "r4", "r5", "r7", "far"]);
  });
});

describe("AsteroidsPage", () => {
  const feed = {
    start: "2026-12-18", end: "2026-12-24", count: 2,
    asteroids: [
      rock("1", 0.5, { name: "2026 XA", diameterMinM: 8, diameterMaxM: 16 }),
      rock("2", 39.2, { name: "1998 WT24", hazardous: true, diameterMinM: 662, diameterMaxM: 1479, velocityKmS: 12.2 }),
    ],
  };

  it("explains each close pass in plain words, calmly", async () => {
    mockApi({ ...signedOut, "GET /api/neo": () => ({ status: 200, body: feed }) });
    renderApp(<AsteroidsPage />, { path: "/asteroides" });

    expect(await screen.findByRole("heading", { name: "¿Hay que preocuparse?" })).toBeInTheDocument();
    expect(screen.getByText(/casi ninguno se puede ver a simple vista/)).toBeInTheDocument();

    const cards = within(screen.getByRole("region", { name: "Los que pasan más cerca" })).getAllByRole("article");
    expect(cards).toHaveLength(2);
    const [close, big] = cards;
    expect(within(close).getByText("Pasa más cerca que la Luna (a la mitad de su distancia).")).toBeInTheDocument();
    expect(within(close).getByText(/del tamaño de un bus/i)).toBeInTheDocument();
    expect(within(close).getByText("Sin riesgo")).toBeInTheDocument();
    expect(within(close).getByText(/se desintegraría/)).toBeInTheDocument();

    expect(within(big).getByText("Pasa a 39 veces la distancia de la Luna.")).toBeInTheDocument();
    expect(within(big).getByText(/de unos 1,1 km: como diez canchas de fútbol en fila/i)).toBeInTheDocument();
    expect(within(big).getByText("Vigilado de cerca, no peligroso hoy")).toBeInTheDocument();
    expect(within(big).getByText(/no un aviso de choque/)).toBeInTheDocument();

    // The full data stays available.
    expect(screen.getByRole("heading", { name: "Datos completos" })).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it("sends signed-out users to sign in when they try to follow one", async () => {
    mockApi({ ...signedOut, "GET /api/neo": () => ({ status: 200, body: feed }) });
    const user = userEvent.setup();
    renderApp(<AsteroidsPage />, { path: "/asteroides" });

    const cards = await screen.findAllByRole("article");
    await user.click(within(cards[0]).getByRole("button", { name: "Seguir «2026 XA»" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/entrar?next=%2Fasteroides");
  });

  it("lets a signed-in user follow an asteroid", async () => {
    const { calls } = mockApi({
      ...signedIn,
      "GET /api/neo": () => ({ status: 200, body: feed }),
      "GET /api/favorites": () => ({ status: 200, body: [] }),
      "POST /api/favorites": (body) => ({ status: 201, body: { ...(body as object), id: "f1", createdAt: "2026-12-18T00:00:00Z" } }),
    });
    const user = userEvent.setup();
    renderApp(<AsteroidsPage />, { path: "/asteroides" });

    const cards = await screen.findAllByRole("article");
    await user.click(within(cards[1]).getByRole("button", { name: "Seguir «1998 WT24»" }));
    expect(await within(cards[1]).findByRole("button", { name: "Dejar de seguir «1998 WT24»" })).toHaveTextContent("Siguiendo");
    expect(calls.find((c) => c.method === "POST")?.body).toMatchObject({ type: "ASTEROID", externalId: "2", title: "1998 WT24" });
  });
});
