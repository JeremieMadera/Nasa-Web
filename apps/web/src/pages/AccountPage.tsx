import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { formatDate } from "../lib/format";

export function AccountPage() {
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

      <section className="rounded-[18px] border-2 border-ink bg-white p-8 shadow-[5px_5px_0_var(--color-ink)]">
        <h2 className="m-0 text-3xl font-extrabold">Tus favoritos</h2>
        <p className="m-0 mt-2 max-w-[60ch]">Muy pronto podrás guardar aquí fotos, asteroides y planetas.</p>
      </section>
    </div>
  );
}
