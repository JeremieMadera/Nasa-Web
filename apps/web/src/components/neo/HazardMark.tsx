/** Status marker: hazardous = rust triangle, otherwise teal circle. Shape + color, never color alone. */
export function HazardMark({ hazardous, size = 14 }: { hazardous: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
      {hazardous ? (
        <path d="M7 1.5 13 12.5H1z" className="fill-rust stroke-ink" strokeWidth="1.5" strokeLinejoin="round" />
      ) : (
        <circle cx="7" cy="7" r="5.5" className="fill-teal stroke-ink" strokeWidth="1.5" />
      )}
    </svg>
  );
}
