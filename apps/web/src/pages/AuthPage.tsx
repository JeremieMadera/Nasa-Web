import { useId, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { safeNext } from "../auth/safeNext";
import { ApiRequestError } from "../lib/api";
import { RetroPlanet } from "../components/Illustrations";
import { usePageTitle } from "../hooks/usePageTitle";

type Mode = "login" | "register";

const COPY = {
  login: { kicker: "TU CUENTA", title: "Entrar", submit: "Entrar", busy: "Entrando…", switchText: "¿No tienes cuenta?", switchLink: "Crear una", switchTo: "/registro" },
  register: { kicker: "NUEVA CUENTA", title: "Crear cuenta", submit: "Crear cuenta", busy: "Creando la cuenta…", switchText: "¿Ya tienes cuenta?", switchLink: "Entrar", switchTo: "/entrar" },
} as const;

function errorMessage(e: unknown, mode: Mode): string {
  if (e instanceof ApiRequestError) {
    if (e.status === 401) return "El email o la contraseña no son correctos.";
    if (e.status === 409) return "Ya existe una cuenta con ese email. Prueba a entrar.";
    if (e.status === 429) return "Demasiados intentos seguidos. Espera 15 minutos y vuelve a probar.";
    if (e.status === 400) return mode === "register" ? "Revisa el email y que la contraseña tenga al menos 8 caracteres." : "Revisa el email y la contraseña.";
  }
  return "No hemos podido conectar con el servidor. Inténtalo de nuevo.";
}

export function AuthPage({ mode }: { mode: Mode }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const copy = COPY[mode];
  usePageTitle(copy.title);
  const id = useId();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) return <Navigate to={next} replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === "register" && password.length < 8) {
      setError("La contraseña tiene que tener al menos 8 caracteres.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(email, password, name.trim() || undefined);
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err, mode));
      setBusy(false);
    }
  }

  const field = "min-h-12 w-full rounded-xl border-2 border-ink bg-white px-4 text-[17px] outline-none focus:shadow-retro";
  const switchHref = params.get("next") ? `${copy.switchTo}?next=${encodeURIComponent(next)}` : copy.switchTo;

  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 py-6 md:grid-cols-[1fr_1.1fr]">
      <div className="hidden flex-col gap-4 md:flex">
        <RetroPlanet />
        <p className="m-0 max-w-[36ch] text-[19px] leading-relaxed">
          Con una cuenta puedes guardar tus fotos, asteroides y planetas favoritos y encontrarlos cuando vuelvas.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate={false} className="flex flex-col gap-5 rounded-[24px] border-[3px] border-ink bg-cream p-7 shadow-retro-lg md:p-9" aria-describedby={error ? `${id}-error` : undefined}>
        <div className="flex flex-col gap-1">
          <p className="m-0 font-mono text-[13px]">{copy.kicker}</p>
          <h1 className="m-0 text-5xl font-extrabold tracking-[-0.035em]">{copy.title}</h1>
        </div>

        {error && (
          <p id={`${id}-error`} role="alert" className="m-0 flex gap-2 rounded-xl border-2 border-ink bg-rust px-4 py-3 text-white">
            <span aria-hidden="true">⚠</span>
            {error}
          </p>
        )}

        {mode === "register" && (
          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[13px]">Nombre <span className="opacity-70">(opcional)</span></span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} className={field} />
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[13px]">Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" spellCheck={false} className={field} />
        </label>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-pw`} className="font-mono text-[13px]">Contraseña</label>
          <div className="relative">
            <input
              id={`${id}-pw`}
              type={showPassword ? "text" : "password"}
              required
              minLength={mode === "register" ? 8 : undefined}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              aria-describedby={mode === "register" ? `${id}-pw-hint` : undefined}
              className={`${field} pr-24`}
            />
            <button type="button" onClick={() => setShowPassword((s) => !s)} aria-pressed={showPassword} className="absolute inset-y-1 right-1 rounded-lg px-3 font-mono text-[13px] underline">
              {showPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
          {mode === "register" && <p id={`${id}-pw-hint`} className="m-0 font-mono text-[12px]">Mínimo 8 caracteres.</p>}
        </div>

        <button type="submit" disabled={busy} className="btn-retro mt-2 justify-center bg-rust text-white disabled:opacity-70">
          {busy ? copy.busy : copy.submit}
        </button>

        <p className="m-0 text-center">
          {copy.switchText}{" "}
          <Link to={switchHref} className="font-extrabold underline underline-offset-4">{copy.switchLink}</Link>
        </p>
      </form>
    </div>
  );
}
