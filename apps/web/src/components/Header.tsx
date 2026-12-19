import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { MODULES, PRIMARY } from "../lib/modules";
import { PlanetLogo } from "./Illustrations";
import { useAuth } from "../auth/AuthProvider";

const pill = (active: boolean) =>
  `flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 font-display text-[15px] font-extrabold transition-colors ${
    active ? "border-ink bg-ink text-cream" : "border-transparent hover:border-ink"
  }`;

/** Closes an open disclosure on Escape (returning focus to its button) and on a click outside it. */
function useDismiss(open: boolean, close: () => void, root: React.RefObject<HTMLElement | null>, button: React.RefObject<HTMLButtonElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        close();
        button.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, close, root, button]);
}

/** "Explorar ▾" on wide screens: a disclosure with the NASA sections, each with one line of description. */
function ExploreDropdown() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { pathname } = useLocation();
  const inside = MODULES.some((m) => pathname.startsWith(m.path));
  useDismiss(open, () => setOpen(false), root, button);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        // Tabbing out of the panel closes it.
        if (open && !root.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button ref={button} type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)} className={pill(inside || open)}>
        Explorar
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute left-0 top-[calc(100%+10px)] z-40 w-[340px] rounded-[18px] border-2 border-ink bg-cream p-2 shadow-[5px_5px_0_var(--color-ink)]"
      >
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {MODULES.map((m) => (
            <li key={m.path}>
              <NavLink
                to={m.path}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `flex flex-col rounded-xl px-4 py-2.5 ${isActive ? "bg-ink text-cream" : "hover:bg-ink/10"}`}
              >
                <span className="font-display text-[16px] font-extrabold">{m.title}</span>
                <span className="font-mono text-[12px] leading-snug">{m.desc}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AccountLink() {
  const { user } = useAuth();
  if (user === undefined) return <span className="min-h-11 w-11" />;
  if (!user) {
    return (
      <NavLink to="/entrar" className={({ isActive }) => pill(isActive)}>
        Entrar
      </NavLink>
    );
  }
  return (
    <Link to="/cuenta" className="flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-white p-1 font-mono text-sm hover:bg-ink/10 sm:pr-4">
      <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-mustard font-display text-[15px] font-extrabold">
        {(user.name || user.email).charAt(0).toUpperCase()}
      </span>
      <span className="max-sm:sr-only">Mi cuenta</span>
    </Link>
  );
}

/**
 * One row on wide screens: logo · Esta noche · Lo que pasa cerca · Explorar ▾ · account.
 * On narrow screens: logo · account · "Menú", which opens every link, grouped.
 */
export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const location = useLocation();
  useDismiss(menuOpen, () => setMenuOpen(false), root, menuButton);

  // Any navigation closes the mobile menu.
  useEffect(() => setMenuOpen(false), [location.pathname, location.search]);

  return (
    <header ref={root} className="relative mx-auto flex w-full max-w-7xl items-center gap-3 px-5 py-4 sm:gap-4 sm:px-6 md:px-8">
      <Link to="/" className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight sm:mr-2 sm:gap-2.5 sm:text-2xl">
        <PlanetLogo />
        SPACE EXPLORER
      </Link>

      <nav aria-label="Principal" className="contents">
        {/* wide screens */}
        <ul className="m-0 hidden list-none items-center gap-1 p-0 lg:flex">
          {PRIMARY.map((m) => (
            <li key={m.path}>
              <NavLink to={m.path} end={m.path === "/"} className={({ isActive }) => pill(isActive)}>
                {m.title}
              </NavLink>
            </li>
          ))}
          <li>
            <ExploreDropdown />
          </li>
        </ul>

        <div className="ml-auto flex items-center gap-2">
          <AccountLink />
          <button
            ref={menuButton}
            type="button"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((o) => !o)}
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border-2 border-ink bg-white px-3 font-display text-[15px] font-extrabold sm:px-4 lg:hidden"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              {menuOpen ? (
                <path d="M4 4l10 10M14 4 4 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              ) : (
                <path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              )}
            </svg>
            <span className="max-sm:sr-only">Menú</span>
          </button>
        </div>

        {/* narrow screens: everything, grouped */}
        <div
          id={menuId}
          hidden={!menuOpen}
          className="absolute inset-x-4 top-full z-40 rounded-[18px] border-2 border-ink bg-cream p-3 shadow-[5px_5px_0_var(--color-ink)] lg:hidden"
        >
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {PRIMARY.map((m) => (
              <li key={m.path}>
                <NavLink
                  to={m.path}
                  end={m.path === "/"}
                  className={({ isActive }) => `flex min-h-12 items-center rounded-xl px-4 font-display text-lg font-extrabold ${isActive ? "bg-ink text-cream" : "hover:bg-ink/10"}`}
                >
                  {m.title}
                </NavLink>
              </li>
            ))}
          </ul>
          <p id={`${menuId}-explore`} className="m-0 mt-3 border-t-2 border-ink/15 px-4 pb-1 pt-3 font-mono text-[12px]">
            EXPLORAR
          </p>
          <ul aria-labelledby={`${menuId}-explore`} className="m-0 grid list-none grid-cols-2 gap-1 p-0">
            {MODULES.map((m) => (
              <li key={m.path}>
                <NavLink
                  to={m.path}
                  className={({ isActive }) => `flex min-h-11 items-center rounded-xl px-4 font-display font-extrabold ${isActive ? "bg-ink text-cream" : "hover:bg-ink/10"}`}
                >
                  {m.title}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}
