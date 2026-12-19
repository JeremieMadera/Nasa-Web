import { Link, NavLink, Outlet } from "react-router";
import { MODULES, PRIMARY } from "../lib/modules";
import { PlanetLogo } from "./Illustrations";
import { useAuth } from "../auth/AuthProvider";

export function Layout() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#contenido"
        className="sr-only z-50 rounded-full border-2 border-ink bg-mustard px-5 py-3 font-extrabold focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
      >
        Saltar al contenido
      </a>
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
        <nav aria-label="Principal" className="order-3 flex w-full flex-col items-center gap-2 font-mono text-sm lg:order-2 lg:w-auto lg:flex-1">
          <ul className="m-0 flex list-none flex-wrap justify-center gap-1.5 p-0">
            {PRIMARY.map((m) => (
              <li key={m.path}>
                <NavLink
                  to={m.path}
                  end={m.path === "/"}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center rounded-full border-2 border-ink px-4 font-display text-[15px] font-extrabold transition-colors ${
                      isActive ? "bg-ink text-cream" : "bg-mustard hover:bg-ink/10"
                    }`
                  }
                >
                  {m.title}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1">
            <span id="explore-label" className="text-[12px]">Explorar:</span>
            <ul aria-labelledby="explore-label" className="m-0 flex list-none flex-wrap justify-center gap-x-1 p-0">
              {MODULES.map((m) => (
                <li key={m.path}>
                  <NavLink
                    to={m.path}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center rounded-full px-3 underline-offset-4 ${isActive ? "bg-ink text-cream" : "underline hover:bg-ink/10"}`
                    }
                  >
                    {m.title}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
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

      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-7xl flex-1 px-6 pb-18 pt-6 outline-none md:px-8">
        <Outlet />
      </main>

      <footer className="bg-ink text-cream">
        <div className="mx-auto max-w-7xl px-6 py-5 font-mono text-[13px] md:px-8">
          <p className="m-0 leading-relaxed">
            Clima: <a href="https://open-meteo.com/" className="underline underline-offset-4">Open-Meteo</a> (CC BY 4.0) · Órbita de la ISS:{" "}
            <a href="https://celestrak.org/" className="underline underline-offset-4">CelesTrak</a> · Posiciones del cielo:{" "}
            <a href="https://github.com/cosinekitty/astronomy" className="underline underline-offset-4">Astronomy Engine</a> · Asteroides, imágenes y
            planetas: <a href="https://api.nasa.gov/" className="underline underline-offset-4">NASA Open APIs</a>
          </p>
          <p className="m-0 mt-1 leading-relaxed">Proyecto independiente, sin afiliación con la NASA.</p>
        </div>
      </footer>
    </div>
  );
}
