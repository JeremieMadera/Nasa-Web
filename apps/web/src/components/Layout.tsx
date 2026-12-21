import { Outlet } from "react-router";
import { Header } from "./Header";

export function Layout() {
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

      <Header />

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
