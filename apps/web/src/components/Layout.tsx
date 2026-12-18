import { Link, NavLink, Outlet } from "react-router";
import { MODULES } from "../lib/modules";
import { PlanetLogo } from "./Illustrations";
import { useAuth } from "../auth/AuthProvider";

export function Layout() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col">
      <div aria-hidden="true" className="flex h-2.5">
        <div className="flex-1 bg-mustard" />
        <div className="flex-1 bg-orange" />
        <div className="flex-1 bg-teal" />
      </div>

      <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-6 px-6 py-5 md:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight">
          <PlanetLogo />
          SPACE EXPLORER
        </Link>
        <nav aria-label="Principal" className="order-3 flex w-full flex-wrap justify-center gap-1.5 font-mono text-sm lg:order-2 lg:w-auto lg:flex-1">
          {MODULES.map((m) => (
            <NavLink
              key={m.path}
              to={m.path}
              className={({ isActive }) =>
                `rounded-full border-2 border-ink px-4 py-2 transition-colors ${
                  isActive ? "bg-ink text-cream" : "hover:bg-ink/10"
                }`
              }
            >
              {m.title}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex justify-end lg:order-3 lg:ml-0">
          {user === undefined ? null : user ? (
            <Link to="/cuenta" className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white p-1 font-mono text-sm hover:bg-ink/10 sm:pr-4">
              <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-mustard font-display text-[15px] font-extrabold">
                {(user.name || user.email).charAt(0).toUpperCase()}
              </span>
              <span className="max-sm:sr-only">Mi cuenta</span>
            </Link>
          ) : (
            <Link to="/entrar" className="flex min-h-11 items-center font-mono text-sm underline underline-offset-4">
              Entrar
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 pb-18 pt-6 md:px-8">
        <Outlet />
      </main>

      <footer className="bg-ink text-cream">
        <div className="mx-auto max-w-7xl px-6 py-5 font-mono text-[13px] md:px-8">
          Datos de NASA Open APIs · Proyecto independiente, sin afiliación con NASA
        </div>
      </footer>
    </div>
  );
}
