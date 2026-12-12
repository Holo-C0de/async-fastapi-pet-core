interface SpinnerProps { className?: string; label?: string; }
export default function Spinner({ className = '', label }: SpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center gap-4 py-16 ${className}`}>
      <div className="relative h-14 w-14" role="status" aria-label="Загрузка">
        <span className="absolute inset-0 animate-ping rounded-full border-2 border-amber-500/40" />
        <span className="absolute inset-2 animate-ping rounded-full border-2 border-amber-500/60 [animation-delay:150ms]" />
        <span className="absolute inset-4 animate-ping rounded-full border-2 border-amber-500/80 [animation-delay:300ms]" />
        <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-500" />
      </div>
      {label && <p className="text-sm text-zinc-400">{label}</p>}
    </div>
  );
}