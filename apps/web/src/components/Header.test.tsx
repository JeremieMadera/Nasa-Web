import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, renderApp, signedIn, signedOut } from "../test/utils";
import { expectNoA11yViolations } from "../test/axe";
import { Header } from "./Header";

// jsdom applies no CSS, so both layouts are in the tree; `hidden` panels are not.
describe("Header", () => {
  it("puts the two main views first and the NASA sections behind 'Explorar'", async () => {
    mockApi(signedOut);
    const user = userEvent.setup();
    renderApp(<Header />, { path: "/marte" });

    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(within(nav).getAllByRole("link", { name: "Esta noche" })[0]).toHaveAttribute("href", "/");
    expect(within(nav).getAllByRole("link", { name: "Lo que pasa cerca" })[0]).toHaveAttribute("href", "/asteroides");
    expect(within(nav).queryByRole("link", { name: /Sistema Solar/ })).not.toBeInTheDocument();

    const explore = within(nav).getByRole("button", { name: "Explorar" });
    expect(explore).toHaveAttribute("aria-expanded", "false");
    await user.click(explore);
    expect(explore).toHaveAttribute("aria-expanded", "true");
    const panel = document.getElementById(explore.getAttribute("aria-controls")!)!;
    expect(within(panel).getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual(["/sistema-solar", "/astronomia", "/tierra", "/marte"]);
    expect(within(panel).getByRole("link", { name: /Marte/ })).toHaveAttribute("aria-current", "page");
    await expectNoA11yViolations();

    // Escape closes it and gives focus back to the button.
    await user.keyboard("{Escape}");
    expect(explore).toHaveAttribute("aria-expanded", "false");
    expect(explore).toHaveFocus();
  });

  it("closes 'Explorar' when you pick a section or click outside", async () => {
    mockApi(signedOut);
    const user = userEvent.setup();
    renderApp(<Header />);
    const explore = screen.getByRole("button", { name: "Explorar" });

    await user.click(explore);
    await user.click(document.body);
    expect(explore).toHaveAttribute("aria-expanded", "false");

    await user.click(explore);
    const panel = document.getElementById(explore.getAttribute("aria-controls")!)!;
    await user.click(within(panel).getByRole("link", { name: /Tierra/ }));
    expect(screen.getByTestId("location")).toHaveTextContent("/tierra");
    expect(explore).toHaveAttribute("aria-expanded", "false");
  });

  it("on small screens, 'Menú' opens every link grouped, and closes after navigating", async () => {
    mockApi(signedOut);
    const user = userEvent.setup();
    renderApp(<Header />);

    const menu = screen.getByRole("button", { name: "Menú" });
    const panel = document.getElementById(menu.getAttribute("aria-controls")!)!;
    expect(panel).not.toBeVisible();

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    expect(panel).toBeVisible();
    expect(within(panel).getByRole("list", { name: "EXPLORAR" })).toBeInTheDocument();
    expect(within(panel).getAllByRole("link")).toHaveLength(6);
    await expectNoA11yViolations();

    await user.click(within(panel).getByRole("link", { name: "Lo que pasa cerca" }));
    expect(screen.getByTestId("location")).toHaveTextContent("/asteroides");
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  it("shows 'Entrar' signed out and 'Mi cuenta' signed in", async () => {
    mockApi(signedOut);
    const { unmount } = renderApp(<Header />);
    expect(await screen.findByRole("link", { name: "Entrar" })).toHaveAttribute("href", "/entrar");
    unmount();

    mockApi({ ...signedIn, "GET /api/favorites": () => ({ status: 200, body: [] }) });
    renderApp(<Header />);
    expect(await screen.findByRole("link", { name: "Mi cuenta" })).toHaveAttribute("href", "/cuenta");
  });
});
