interface FoxLogoProps { className?: string; }
export default function FoxLogo({ className = 'h-8 w-8' }: FoxLogoProps) {
  return (
    <svg viewBox="0 0 420 360" className={className} aria-hidden="true">
      <path d="M60 20 L160 105 L48 155 Z" fill="#f97316" /><path d="M85 55 L140 102 L70 128 Z" fill="#7c2d12" /><path d="M360 20 L260 105 L372 155 Z" fill="#f97316" /><path d="M335 55 L280 102 L350 128 Z" fill="#7c2d12" /><path d="M52 158 C120 92 300 92 368 158 L210 345 Z" fill="#f97316" /><path d="M210 345 L150 250 Q210 218 270 250 Z" fill="#fafafa" /><circle cx="150" cy="200" r="13" fill="#18181b" /><circle cx="270" cy="200" r="13" fill="#18181b" /><circle cx="210" cy="300" r="12" fill="#18181b" />
    </svg>
  );
}