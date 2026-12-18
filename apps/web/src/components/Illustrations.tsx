export function PlanetLogo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r="10" className="fill-orange" />
      <ellipse cx="17" cy="17" rx="16" ry="5" fill="none" className="stroke-ink" strokeWidth="2.5" transform="rotate(-20 17 17)" />
    </svg>
  );
}

/** Retro ringed planet, used when APOD has no picture (or while it loads). */
export function RetroPlanet({ label = "Ilustración retro de un planeta con anillos" }: { label?: string }) {
  return (
    <svg viewBox="0 0 500 500" className="block h-full w-full" role="img" aria-label={label}>
      <rect width="500" height="500" className="fill-ink" />
      <g className="fill-cream">
        <circle cx="90" cy="120" r="3" /><circle cx="400" cy="90" r="2" /><circle cx="420" cy="380" r="3" />
        <circle cx="120" cy="400" r="2" /><circle cx="250" cy="60" r="2" /><circle cx="60" cy="260" r="2" />
      </g>
      <circle cx="250" cy="260" r="120" className="fill-mustard" />
      <path d="M134 230h232M140 280h220M160 325h180" className="stroke-orange" strokeWidth="18" />
      <ellipse cx="250" cy="260" rx="210" ry="46" fill="none" className="stroke-cream" strokeWidth="10" transform="rotate(-14 250 260)" />
    </svg>
  );
}
