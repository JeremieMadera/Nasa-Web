import { fmt } from "../../lib/format";

/** The Sun is not in /api/planets: its facts are fixed, so they live here. */
export const SUN = {
  slug: "sun",
  name: "Sol",
  color: "#F0A92B",
  diameterKm: 1_392_700,
  /** 10^24 kg, the unit used for the planets */
  massE24: 1_989_000,
  surfaceTemperatureC: 5_500,
  /** m/s² */
  gravity: 274,
  rotation: "25 días (ecuador)",
  description:
    "La estrella del sistema solar: una esfera de gas caliente, sobre todo hidrógeno y helio, que brilla porque en su núcleo " +
    "el hidrógeno se fusiona en helio. Tiene el 99,86 % de toda la masa del sistema solar y su gravedad mantiene a los ocho " +
    "planetas en órbita. Su luz tarda unos 8 minutos y 20 segundos en llegar a la Tierra.",
} as const;

const EARTH_DIAMETER_KM = 12_756;

const stats: { label: string; value: string; note?: string }[] = [
  { label: "Diámetro", value: `${fmt(SUN.diameterKm)} km`, note: `×${fmt(SUN.diameterKm / EARTH_DIAMETER_KM)} la Tierra` },
  { label: "Masa", value: "1,989 × 10³⁰ kg", note: "×333.000 la Tierra" },
  { label: "Distancia a la Tierra", value: "149,6 M km", note: "1 UA" },
  { label: "Edad", value: "4.600 millones de años" },
  { label: "Rotación", value: "25 días", note: "en el ecuador; 35 en los polos" },
  { label: "Temperatura en la superficie", value: `${fmt(SUN.surfaceTemperatureC)} °C`, note: "15 millones °C en el núcleo" },
  { label: "Gravedad", value: `${fmt(SUN.gravity)} m/s²`, note: "×28 la Tierra" },
  { label: "Composición", value: "73 % hidrógeno", note: "25 % helio, 2 % otros" },
];

export function SunCard() {
  return (
    <article className="flex flex-col gap-5 rounded-[18px] border-2 border-ink bg-white p-6 shadow-[5px_5px_0_var(--color-ink)]">
      <div className="flex flex-wrap items-center gap-4">
        <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
          <circle cx="28" cy="28" r="24" fill={SUN.color} className="stroke-ink" strokeWidth="3" />
        </svg>
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[13px]">00 · Estrella enana amarilla (G2V)</span>
          <h2 className="m-0 text-[40px] font-extrabold leading-none tracking-tight">{SUN.name}</h2>
        </div>
      </div>
      <p className="m-0 max-w-[62ch] text-[17px] leading-relaxed">{SUN.description}</p>
      <dl className="m-0 grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border-2 border-ink/15 bg-cream/60 px-4 py-3">
            <dt className="font-mono text-[12px]">{s.label}</dt>
            <dd className="m-0 mt-1 text-lg font-extrabold leading-tight">{s.value}</dd>
            {s.note && <dd className="m-0 font-mono text-[12px]">{s.note}</dd>}
          </div>
        ))}
      </dl>
      <p className="m-0 rounded-xl border-2 border-ink bg-mustard/30 px-4 py-3 text-[15px] font-bold">
        Nunca mires el Sol directamente ni con binoculares o telescopio sin un filtro solar certificado: daña la vista al instante.
      </p>
    </article>
  );
}
