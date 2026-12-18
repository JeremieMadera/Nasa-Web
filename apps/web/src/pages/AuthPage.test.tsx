import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthPage } from "./AuthPage";
import { ADA, mockApi, renderApp, signedIn, signedOut } from "../test/utils";

const fill = async (email: string, password: string) => {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Contraseña"), password);
  return user;
};

describe("AuthPage (login)", () => {
  it("shows a Spanish error and stays on the page when the password is wrong", async () => {
    mockApi({ ...signedOut, "POST /api/auth/login": () => ({ status: 401, body: { status: "error", message: "Incorrect email or password" } }) });
    renderApp(<AuthPage mode="login" />, { path: "/entrar", routePath: "/entrar" });

    const user = await fill("ada@test.dev", "mala");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("El email o la contraseña no son correctos.");
    expect(screen.getByTestId("location")).toHaveTextContent("/entrar");
  });

  it("signs in, sends the credentials and returns to ?next", async () => {
    const api = mockApi({ ...signedOut, "POST /api/auth/login": () => ({ status: 200, body: { user: ADA } }), "GET /api/favorites": () => ({ status: 200, body: [] }) });
    renderApp(<AuthPage mode="login" />, { path: "/entrar?next=%2Fmarte%3Fsol%3D10", routePath: "/entrar" });

    const user = await fill("ada@test.dev", "orbita-lunar-42");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByTestId("location")).toHaveTextContent("/marte?sol=10");
    expect(api.calls.find((c) => c.method === "POST")?.body).toEqual({ email: "ada@test.dev", password: "orbita-lunar-42" });
  });

  it("ignores a ?next that points to another site", async () => {
    mockApi({ ...signedOut, "POST /api/auth/login": () => ({ status: 200, body: { user: ADA } }), "GET /api/favorites": () => ({ status: 200, body: [] }) });
    renderApp(<AuthPage mode="login" />, { path: "/entrar?next=%2F%2Fevil.example", routePath: "/entrar" });

    const user = await fill("ada@test.dev", "orbita-lunar-42");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Página de la cuenta")).toBeInTheDocument();
  });

  it("the password can be shown and hidden", async () => {
    mockApi(signedOut);
    renderApp(<AuthPage mode="login" />, { path: "/entrar", routePath: "/entrar" });
    const user = userEvent.setup();
    const input = await screen.findByLabelText("Contraseña");
    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Mostrar" }));
    expect(input).toHaveAttribute("type", "text");
  });

  it("already signed in: goes straight on", async () => {
    mockApi({ ...signedIn, "GET /api/favorites": () => ({ status: 200, body: [] }) });
    renderApp(<AuthPage mode="login" />, { path: "/entrar", routePath: "/entrar" });
    expect(await screen.findByText("Página de la cuenta")).toBeInTheDocument();
  });
});

describe("AuthPage (register)", () => {
  it("explains a taken email", async () => {
    mockApi({ ...signedOut, "POST /api/auth/register": () => ({ status: 409, body: { status: "error", message: "exists" } }) });
    renderApp(<AuthPage mode="register" />, { path: "/registro", routePath: "/registro" });

    const user = await fill("ada@test.dev", "orbita-lunar-42");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Ya existe una cuenta con ese email");
  });

  it("asks for at least 8 characters before sending anything", async () => {
    const api = mockApi(signedOut);
    renderApp(<AuthPage mode="register" />, { path: "/registro", routePath: "/registro" });

    const user = await fill("ada@test.dev", "corta");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("al menos 8 caracteres");
    expect(api.calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });
});
