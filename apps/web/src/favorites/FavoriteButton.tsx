import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { NewFavorite } from "@nasa-explorer/shared";
import { useAuth } from "../auth/AuthProvider";
import { useFavorites } from "./FavoritesProvider";

interface Props {
  item: NewFavorite;
  /** compact = icon only (tables, tight spots); on-dark = for dark backgrounds */
  variant?: "default" | "compact" | "on-dark";
  /** "follow" words it as following (asteroids) instead of saving */
  verb?: "save" | "follow";
}

export function Star({ filled, className = "" }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path
        d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"
        className={filled ? "fill-mustard stroke-ink" : "fill-transparent stroke-current"}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Saves/removes a favorite. Signed-out users are sent to sign in and brought back. */
export function FavoriteButton({ item, variant = "default", verb = "save" }: Props) {
  const { user } = useAuth();
  const { isSaved, toggle } = useFavorites();
  const navigate = useNavigate();
  const location = useLocation();
  const [failed, setFailed] = useState(false);
  const saved = !!user && isSaved(item.type, item.externalId);

  const onClick = async () => {
    if (!user) {
      navigate(`/entrar?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    setFailed(false);
    try {
      await toggle(item);
    } catch {
      setFailed(true);
    }
  };

  const label =
    verb === "follow"
      ? saved ? `Dejar de seguir «${item.title}»` : `Seguir «${item.title}»`
      : saved ? `Quitar «${item.title}» de favoritos` : `Guardar «${item.title}» en favoritos`;
  const status = failed && (
    <span role="alert" className="font-mono text-[12px]">
      No se pudo guardar. Prueba otra vez.
    </span>
  );

  if (variant === "compact") {
    return (
      <span className="inline-flex items-center gap-2">
        <button type="button" onClick={onClick} aria-pressed={saved} aria-label={label} title={label} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/10">
          <Star filled={saved} />
        </button>
        {status}
      </span>
    );
  }

  const tone = variant === "on-dark" ? "bg-cream text-ink" : saved ? "bg-mustard text-ink" : "bg-white text-ink";
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={onClick} aria-pressed={saved} aria-label={label} className={`btn-retro min-h-11 gap-2 px-4 text-[15px] ${tone}`}>
        <Star filled={saved} />
        {verb === "follow" ? (saved ? "Siguiendo" : "Seguir") : saved ? "Guardado" : "Guardar"}
      </button>
      {status}
    </span>
  );
}
