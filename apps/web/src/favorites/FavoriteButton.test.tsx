import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { NewFavorite } from "@nasa-explorer/shared";
import { FavoriteButton } from "./FavoriteButton";
import { mockApi, renderApp, signedIn, signedOut } from "../test/utils";

const saturn: NewFavorite = { type: "PLANET", externalId: "saturn", title: "Saturno", href: "/sistema-solar?planeta=saturn" };
const saved = (f: NewFavorite) => ({ ...f, id: "f1", createdAt: "2026-12-17T00:00:00Z" });

describe("FavoriteButton", () => {
  it("signed out: sends to sign in and remembers where to come back", async () => {
    mockApi(signedOut);
    renderApp(<FavoriteButton item={saturn} />, { path: "/sistema-solar?planeta=saturn" });
    await userEvent.click(await screen.findByRole("button", { name: /Guardar «Saturno»/ }));
    expect(screen.getByTestId("location")).toHaveTextContent("/entrar?next=%2Fsistema-solar%3Fplaneta%3Dsaturn");
  });

  it("saves and then removes, telling assistive tech its state", async () => {
    const api = mockApi({
      ...signedIn,
      "GET /api/favorites": () => ({ status: 200, body: [] }),
      "POST /api/favorites": (body) => ({ status: 201, body: saved(body as NewFavorite) }),
      "DELETE /api/favorites/PLANET/saturn": () => ({ status: 204 }),
    });
    renderApp(<FavoriteButton item={saturn} />);
    const user = userEvent.setup();

    const button = await screen.findByRole("button", { name: /Guardar «Saturno»/ });
    await waitFor(() => expect(api.calls.some((c) => c.path === "/api/favorites")).toBe(true));
    expect(button).toHaveAttribute("aria-pressed", "false");

    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(button).toHaveTextContent("Guardado");
    expect(api.calls.find((c) => c.method === "POST")?.body).toEqual(saturn);

    await user.click(button);
    await waitFor(() => expect(button).toHaveAttribute("aria-pressed", "false"));
    expect(api.calls.at(-1)).toMatchObject({ method: "DELETE", path: "/api/favorites/PLANET/saturn" });
  });

  it("shows it as saved when it already is", async () => {
    mockApi({ ...signedIn, "GET /api/favorites": () => ({ status: 200, body: [saved(saturn)] }) });
    renderApp(<FavoriteButton item={saturn} />);
    expect(await screen.findByRole("button", { name: /Quitar «Saturno»/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("undoes the change and says so when the server fails", async () => {
    mockApi({
      ...signedIn,
      "GET /api/favorites": () => ({ status: 200, body: [] }),
      "POST /api/favorites": () => ({ status: 500, body: { status: "error", message: "boom" } }),
    });
    renderApp(<FavoriteButton item={saturn} />);
    const user = userEvent.setup();
    const button = await screen.findByRole("button", { name: /Guardar «Saturno»/ });
    await user.click(button);

    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar");
    expect(button).toHaveAttribute("aria-pressed", "false");
  });
});
