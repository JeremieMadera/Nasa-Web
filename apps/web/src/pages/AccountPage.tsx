import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { formatDate } from "../lib/format";
import { FavoritesList } from "../favorites/FavoritesList";
import { MySites } from "../components/account/MySites";
import { FollowedAsteroids } from "../components/account/FollowedAsteroids";
import { usePageTitle } from "../hooks/usePageTitle";

export function AccountPage() {
  usePageTitle("Tu cuenta");
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  if (!user) return null;

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <p className="m-0 font-mono text-[13px]">TU CUENTA</p>
          <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em] md:text-[64px]">Hola{user.name ? `, ${user.name}` : ""}</h1>
          <p className="m-0 font-mono text-[13px]">{user.email} · desde el {formatDate(user.createdAt.slice(0, 10))}</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await logout({ beforeClear: () => navigate("/", { replace: true }) });
            } catch {
              setBusy(false);
            }
          }}
          className="btn-retro bg-white"
        >
          {busy ? "Saliendo…" : "Cerrar sesión"}
        </button>
      </header>

      <section aria-labelledby="sites" className="flex flex-col gap-5">
        <h2 id="sites" className="m-0 text-[36px] font-extrabold tracking-[-0.03em] md:text-[44px]">Mis lugares de observación</h2>
        <MySites />
      </section>

      <section aria-labelledby="followed" className="flex flex-col gap-5">
        <h2 id="followed" className="m-0 text-[36px] font-extrabold tracking-[-0.03em] md:text-[44px]">Asteroides que sigues</h2>
        <FollowedAsteroids />
      </section>

      <section aria-labelledby="favs" className="flex flex-col gap-5">
        <h2 id="favs" className="m-0 text-[36px] font-extrabold tracking-[-0.03em] md:text-[44px]">Tus favoritos</h2>
        <FavoritesList exclude={["ASTEROID"]} />
      </section>
    </div>
  );
}
