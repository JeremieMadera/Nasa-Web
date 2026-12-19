import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Favorite, ObservingSite } from "@nasa-explorer/shared";
import { mockApi, renderApp, signedIn } from "../test/utils";
import { expectNoA11yViolations } from "../test/axe";
import { AccountPage } from "./AccountPage";

const casa: ObservingSite = { id: "s1", name: "Casa", lat: -33.45, lon: -70.67, timeZone: "America/Santiago", createdAt: "2026-12-18T00:00:00Z" };
const followed: Favorite = {
  id: "f1", type: "ASTEROID", externalId: "2", title: "1998 WT24", createdAt: "2026-12-18T00:00:00Z",
  subtitle: "Potencialmente peligroso · pasó a 39,2 × Luna el 24 de diciembre de 2026", href: "/asteroides?desde=2026-12-24",
};
const planet: Favorite = { id: "f2", type: "PLANET", externalId: "saturn", title: "Saturno", createdAt: "2026-12-18T00:00:00Z", href: "/sistema-solar?planeta=saturn" };

beforeEach(() => localStorage.clear());

describe("AccountPage", () => {
  it("shows my places, the asteroids I follow and the rest of my favorites, each once", async () => {
    mockApi({
      ...signedIn,
      "GET /api/sites": () => ({ status: 200, body: [casa] }),
      "GET /api/favorites": () => ({ status: 200, body: [followed, planet] }),
    });
    renderApp(<AccountPage />, { path: "/cuenta", routePath: "/cuenta" });

    const sites = await screen.findByRole("region", { name: "Mis lugares de observación" });
    expect(await within(sites).findByRole("heading", { name: "Casa" })).toBeInTheDocument();
    expect(within(sites).getByText("33,45° S · 70,67° O")).toBeInTheDocument();

    const asteroids = screen.getByRole("region", { name: "Asteroides que sigues" });
    expect(await within(asteroids).findByRole("link", { name: "1998 WT24" })).toHaveAttribute("href", "/asteroides?desde=2026-12-24");

    const favs = screen.getByRole("region", { name: "Tus favoritos" });
    expect(await within(favs).findByRole("link", { name: "Saturno" })).toBeInTheDocument();
    expect(within(favs).queryByText("1998 WT24")).not.toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it("'Ver esta noche' opens tonight's sky for that place", async () => {
    mockApi({
      ...signedIn,
      "GET /api/sites": () => ({ status: 200, body: [casa] }),
      "GET /api/favorites": () => ({ status: 200, body: [] }),
    });
    const user = userEvent.setup();
    renderApp(<AccountPage />, { path: "/cuenta", routePath: "/cuenta" });

    await user.click(await screen.findByRole("button", { name: "Ver esta noche" }));
    expect(screen.getByTestId("location")).toHaveTextContent(/^\/$/);
    expect(JSON.parse(localStorage.getItem("space-explorer:place")!)).toEqual({ name: "Casa", lat: -33.45, lon: -70.67, timeZone: "America/Santiago" });
  });

  it("removes a place and unfollows an asteroid", async () => {
    const { calls } = mockApi({
      ...signedIn,
      "GET /api/sites": () => ({ status: 200, body: [casa] }),
      "DELETE /api/sites/s1": () => ({ status: 204 }),
      "GET /api/favorites": () => ({ status: 200, body: [followed] }),
      "DELETE /api/favorites/ASTEROID/2": () => ({ status: 204 }),
    });
    const user = userEvent.setup();
    renderApp(<AccountPage />, { path: "/cuenta", routePath: "/cuenta" });

    await user.click(await screen.findByRole("button", { name: "Quitar «Casa» de tus lugares" }));
    expect(await screen.findByText("Aún no guardas ningún lugar")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Dejar de seguir «1998 WT24»" }));
    expect(await screen.findByText(/No sigues ningún asteroide/)).toBeInTheDocument();
    await waitFor(() => expect(calls.filter((c) => c.method === "DELETE").map((c) => c.path)).toEqual(["/api/sites/s1", "/api/favorites/ASTEROID/2"]));
  });
});
