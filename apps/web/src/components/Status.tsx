export function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4 rounded-2xl border-2 border-ink bg-white p-6 shadow-retro">
      <p className="m-0 text-xl font-extrabold">No pudimos contactar con la NASA</p>
      <p className="m-0 font-mono text-sm">{message}</p>
      <button type="button" onClick={onRetry} className="btn-retro bg-mustard text-ink">
        Reintentar
      </button>
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-xl bg-ink/10 motion-reduce:animate-none ${className}`} />;
}
