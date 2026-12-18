import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Asteroid } from "@nasa-explorer/shared";
import { AsteroidTable } from "./AsteroidTable";
import { mockApi, renderApp, signedOut } from "../../test/utils";

const make = (id: string, name: string, velocityKmS: number, hazardous: boolean, approachAt: string): Asteroid => ({
  id, name, jplUrl: `https://ssd.jpl.nasa.gov/?sstr=${id}`, hazardous, diameterMinM: 10, diameterMaxM: 20,
  approachAt, velocityKmS, missDistanceKm: 1e7, missDistanceLunar: 26,
});
const rows = [
  make("1", "Alfa", 12, false, "2026-12-17T10:00:00Z"),
  make("2", "Beta", 30, true, "2026-12-17T01:00:00Z"),
  make("3", "Gamma", 5, false, "2026-12-18T00:00:00Z"),
];
const names = () => within(screen.getByRole("table")).getAllByRole("rowheader").map((r) => r.textContent);

describe("AsteroidTable", () => {
  it("starts in approach order and sorts by any column, both ways", async () => {
    mockApi(signedOut);
    renderApp(<AsteroidTable asteroids={rows} picked={null} />);
    const user = userEvent.setup();
    expect(names()).toEqual(["Beta", "Alfa", "Gamma"]);

    const velocity = screen.getByRole("button", { name: /Velocidad/ });
    await user.click(velocity);
    expect(names()).toEqual(["Gamma", "Alfa", "Beta"]);
    expect(velocity.closest("th")).toHaveAttribute("aria-sort", "ascending");
    await user.click(velocity);
    expect(names()).toEqual(["Beta", "Alfa", "Gamma"]);
    expect(velocity.closest("th")).toHaveAttribute("aria-sort", "descending");
  });

  it("can show only the potentially hazardous ones, labelled in words", async () => {
    mockApi(signedOut);
    renderApp(<AsteroidTable asteroids={rows} picked={null} />);
    await userEvent.click(screen.getByLabelText("Solo potencialmente peligrosos"));
    expect(names()).toEqual(["Beta"]);
    expect(within(screen.getByRole("table")).getByText("Potencialmente peligroso")).toBeInTheDocument();
  });
});
