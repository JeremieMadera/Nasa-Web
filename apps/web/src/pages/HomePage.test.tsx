import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { NightOutlook, Tonight } from "@nasa-explorer/shared";
import { mockApi, renderApp, signedIn, signedOut } from "../test/utils";
import { HomePage } from "./HomePage";
import { expectNoA11yViolations } from "../test/axe";
import { whereToLook } from "../components/tonight/WhatToSee";
import { render } from "@testing-library/react";

const TZ = "America/Santiago";
const night = (date: string, verdict: NightOutlook["verdict"], extra: Partial<NightOutlook> = {}): NightOutlook => ({
  date, verdict, window: null, moonInterference: "strong", cloudCover: 90, moonPhase: "waxing-gibbous", issPasses: 0, ...extra,
});

/** Santiago, night of 2026-12-18: hours from local noon (15:00Z), dark from 22:00 to 05:00 local. */
function tonight(date = "2026-12-18"): Tonight {
  const sun = [70, 60, 48, 36, 24, 12, 1, -8, -16, -24, -30, -33, -32, -28, -21, -13, -4, 6, 17, 29, 41, 53, 64, 72];
  const hours = sun.map((sunAltitude, i) => ({ at: new Date(Date.parse("2026-12-18T15:00:00Z") + i * 3_600_000).toISOString(), sunAltitude, moonAltitude: 20 }));
  return {
    location: { lat: -33.45, lon: -70.67, timeZone: TZ },
    sky: {
      date, timeZone: TZ, lat: -33.45, lon: -70.67,
      sun: { set: "2026-12-18T23:51:00.000Z", rise: "2026-12-19T09:29:00.000Z", darkStart: "2026-12-19T01:34:00.000Z", darkEnd: "2026-12-19T07:45:00.000Z" },
      moon: { rise: "2026-12-18T18:09:00.000Z", set: "2026-12-19T05:30:00.000Z", phase: "waxing-gibbous", illumination: 0.69 },
      planets: [
        { slug: "mercury", name: "Mercurio", visible: false, from: null, to: null, best: null, magnitude: -0.8 },
        { slug: "saturn", name: "Saturno", visible: true, from: "2026-12-19T00:30:00.000Z", to: "2026-12-19T04:30:00.000Z", best: { at: "2026-12-19T00:30:00.000Z", altitude: 52.5, azimuth: 315 }, magnitude: 0.7 },
      ],
      hours,
    },
    clouds: hours.map((h) => ({ at: h.at, cloudCover: 10 })),
    iss: [
      {
        start: { at: "2026-12-19T02:45:00.000Z", altitude: 10, azimuth: 200 },
        peak: { at: "2026-12-19T02:46:00.000Z", altitude: 18.5, azimuth: 190 },
        end: { at: "2026-12-19T02:47:00.000Z", altitude: 10, azimuth: 180 },
      },
    ],
    nights: [
      night(date, "good", { window: { start: "2026-12-19T01:00:00.000Z", end: "2026-12-19T08:00:00.000Z", cloudCover: 10 }, cloudCover: 10, issPasses: 1 }),
      night("2026-12-19", "poor"),
      night("2026-12-20", "poor"),
      night("2026-12-21", "fair", { cloudCover: 50 }),
      night("2026-12-22", "poor"),
      night("2026-12-23", "great", { cloudCover: 5, moonInterference: "none" }),
      night("2026-12-24", "poor"),
    ],
    headline: "Buena noche para observar entre las 22 y las 05 h",
    sources: { weather: true, iss: true },
  };
}

const neo = { status: 200, body: { start: "2026-12-18", end: "2026-12-24", count: 0, asteroids: [] } };
const PLACE_KEY = "space-explorer:place";

beforeEach(() => localStorage.clear());

describe("HomePage · Esta noche", () => {
  it("asks where you are, finds the city and shows what to see", async () => {
    const { calls } = mockApi({
      ...signedOut,
      "GET /api/neo": () => neo,
      "GET /api/places": () => ({
        status: 200,
        body: [{ name: "Santiago", region: "Región Metropolitana", country: "Chile", lat: -33.4569, lon: -70.6483, timeZone: TZ }],
      }),
      "GET /api/tonight": () => ({ status: 200, body: tonight() }),
    });
    const user = userEvent.setup();
    renderApp(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "¿Qué se ve en el cielo esta noche?" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("O busca una ciudad"), "Santia");
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await user.click(await screen.findByRole("button", { name: /Santiago.*Región Metropolitana, Chile/ }));

    expect(await screen.findByRole("heading", { level: 1, name: "Buena noche para observar entre las 22 y las 05 h" })).toBeInTheDocument();
    const req = calls.find((c) => c.path.startsWith("/api/tonight"))!;
    const q = new URL(req.path, "http://x").searchParams;
    // Rounded before it ever leaves the browser.
    expect(q.get("lat")).toBe("-33.46");
    expect(q.get("lon")).toBe("-70.65");
    expect(q.get("tz")).toBe(TZ);
    expect(JSON.parse(localStorage.getItem(PLACE_KEY)!)).toEqual({ name: "Santiago", lat: -33.46, lon: -70.65, timeZone: TZ });

    const see = screen.getByRole("region", { name: "Qué mirar" });
    expect(within(see).getByRole("heading", { name: "Saturno" })).toBeInTheDocument();
    expect(within(see).getByText(/búscalo apenas oscurezca/)).toHaveTextContent("Se va poniendo: búscalo apenas oscurezca, hacia el noroeste, alto en el cielo (53°) a las 21:30.");
    expect(within(see).getByText(/Aparece a las 23:45 por el sur/)).toBeInTheDocument();
    expect(within(see).getByText(/Paso bajo y corto/)).toBeInTheDocument();
    expect(within(see).getByText(/No se ve esta noche: Mercurio/)).toHaveTextContent("No se ve esta noche: Mercurio (está bajo el horizonte o demasiado cerca del Sol).");
    expect(screen.getByText(/La mejor: el miércoles 23/)).toBeInTheDocument();
  });

  it("remembers the place, and opens another night from the strip", async () => {
    localStorage.setItem(PLACE_KEY, JSON.stringify({ name: "Santiago", lat: -33.45, lon: -70.67, timeZone: TZ }));
    const { calls } = mockApi({
      ...signedOut,
      "GET /api/neo": () => neo,
      "GET /api/tonight": () => {
        const last = calls.filter((c) => c.path.startsWith("/api/tonight")).at(-1)!;
        return { status: 200, body: tonight(new URL(last.path, "http://x").searchParams.get("date") ?? "2026-12-18") };
      },
    });
    const user = userEvent.setup();
    renderApp(<HomePage />);

    expect(await screen.findByText("Cielo de")).toBeInTheDocument();
    const strip = await screen.findByRole("region", { name: "Los próximos días" });
    const selected = within(strip).getByRole("button", { pressed: true });
    expect(selected).toHaveTextContent(/viernes 18/);
    expect(selected).toHaveTextContent("Buena");

    await user.click(within(strip).getByRole("button", { name: /miércoles 23.*Excelente/ }));
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/?fecha=2026-12-23"));
    await waitFor(() => expect(calls.some((c) => c.path.includes("date=2026-12-23"))).toBe(true));
    expect(await screen.findByRole("button", { name: "Esta noche" })).toBeInTheDocument();
  });

  it("explains a refused location and keeps the search available", async () => {
    mockApi({ ...signedOut, "GET /api/neo": () => neo });
    vi.stubGlobal("navigator", {
      ...navigator,
      geolocation: { getCurrentPosition: (_ok: unknown, fail: (e: { code: number }) => void) => fail({ code: 1 }) },
    });
    const user = userEvent.setup();
    renderApp(<HomePage />);

    await user.click(screen.getByRole("button", { name: /Usar mi ubicación/ }));
    expect(screen.getByText(/No diste permiso para usar tu ubicación/)).toHaveAttribute("role", "status");
    expect(screen.getByLabelText("O busca una ciudad")).toBeInTheDocument();
  });

  it("says so when the weather service is down", async () => {
    localStorage.setItem(PLACE_KEY, JSON.stringify({ name: "Santiago", lat: -33.45, lon: -70.67, timeZone: TZ }));
    const body = tonight();
    body.sources.weather = false;
    body.clouds = body.clouds.map((c) => ({ ...c, cloudCover: null }));
    mockApi({ ...signedOut, "GET /api/neo": () => neo, "GET /api/tonight": () => ({ status: 200, body }) });
    renderApp(<HomePage />);

    expect(await screen.findByText(/El servicio del clima no respondió/)).toBeInTheDocument();
    expect(screen.getByText(/No hay pronóstico de nubes para esta fecha/)).toBeInTheDocument();
  });

  it("switches between my saved places and saves a new one", async () => {
    localStorage.setItem(PLACE_KEY, JSON.stringify({ name: "Tu ubicación", lat: -33.04, lon: -71.63 }));
    const casa = { id: "s1", name: "Casa", lat: -33.45, lon: -70.67, timeZone: TZ, createdAt: "2026-12-18T00:00:00Z" };
    const { calls } = mockApi({
      ...signedIn,
      "GET /api/favorites": () => ({ status: 200, body: [] }),
      "GET /api/neo": () => neo,
      "GET /api/tonight": () => ({ status: 200, body: tonight() }),
      "GET /api/sites": () => ({ status: 200, body: [casa] }),
      "POST /api/sites": (body) => ({ status: 201, body: { ...(body as object), id: "s2", createdAt: "2026-12-18T01:00:00Z" } }),
    });
    const user = userEvent.setup();
    renderApp(<HomePage />);

    const mine = await screen.findByRole("navigation", { name: "Mis lugares" });
    expect(within(mine).getByRole("button", { name: "Casa" })).toHaveAttribute("aria-pressed", "false");

    // Save where I am now, giving it a name.
    await user.click(screen.getByRole("button", { name: "☆ Guardar este lugar" }));
    await user.type(screen.getByLabelText("Nombre del lugar"), "Mirador");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText("«Mirador» guardado en tus lugares.")).toBeInTheDocument();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ name: "Mirador", lat: -33.04, lon: -71.63 });
    expect(within(mine).getByRole("button", { name: "Mirador" })).toHaveAttribute("aria-pressed", "true");

    // One tap to another saved place.
    await user.click(within(mine).getByRole("button", { name: "Casa" }));
    await waitFor(() => expect(calls.some((c) => c.path.startsWith("/api/tonight?lat=-33.45&lon=-70.67"))).toBe(true));
    expect(within(mine).getByRole("button", { name: "Casa" })).toHaveAttribute("aria-pressed", "true");
  });

  it("invites signed-out users to sign in to save places", async () => {
    mockApi({ ...signedOut, "GET /api/neo": () => neo });
    renderApp(<HomePage />);
    expect(await screen.findByRole("link", { name: "Entra" })).toHaveAttribute("href", "/entrar?next=%2F");
  });

  it("has no accessibility violations once the night is shown", async () => {
    localStorage.setItem(PLACE_KEY, JSON.stringify({ name: "Santiago", lat: -33.45, lon: -70.67, timeZone: TZ }));
    mockApi({ ...signedOut, "GET /api/neo": () => neo, "GET /api/tonight": () => ({ status: 200, body: tonight() }) });
    renderApp(<HomePage />);
    await screen.findByRole("region", { name: "Qué mirar" });
    await expectNoA11yViolations();
  });

  it("moves focus to the answer after choosing a place", async () => {
    mockApi({
      ...signedOut,
      "GET /api/neo": () => neo,
      "GET /api/places": () => ({ status: 200, body: [{ name: "Santiago", region: "", country: "Chile", lat: -33.45, lon: -70.67, timeZone: TZ }] }),
      "GET /api/tonight": () => ({ status: 200, body: tonight() }),
    });
    const user = userEvent.setup();
    renderApp(<HomePage />);
    await user.type(screen.getByLabelText("O busca una ciudad"), "Santiago");
    await user.click(screen.getByRole("button", { name: "Buscar" }));
    await user.click(await screen.findByRole("button", { name: /Santiago/ }));
    const answer = await screen.findByRole("heading", { level: 1, name: /Buena noche/ });
    await waitFor(() => expect(answer).toHaveFocus());
  });
});

describe("whereToLook", () => {
  const planet = (from: string, best: string, to: string) => ({
    slug: "jupiter", name: "Júpiter", visible: true, magnitude: -2.3, from, to,
    best: { at: best, altitude: 43.2, azimuth: 0 },
  });
  const text = (p: ReturnType<typeof planet>) => render(<p>{whereToLook(p, TZ)}</p>).container.textContent;

  it("still rising at dawn: look just before it gets light", () => {
    expect(text(planet("2026-12-19T04:20:00.000Z", "2026-12-19T08:50:00.000Z", "2026-12-19T08:50:00.000Z"))).toBe(
      "Sube durante la madrugada: búscalo hacia el norte justo antes de que aclare, cuando está a media altura (43°), hacia las 05:50.",
    );
  });
  it("highest in the middle of the night: when and where", () => {
    expect(text(planet("2026-12-19T00:00:00.000Z", "2026-12-19T03:00:00.000Z", "2026-12-19T06:00:00.000Z"))).toBe(
      "Mira hacia el norte, a media altura (43°) hacia las 00:00.",
    );
  });
});
