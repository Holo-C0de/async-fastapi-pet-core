interface HeroFoxProps { className?: string; }
export default function HeroFox({ className = '' }: HeroFoxProps) {
  return (
    <svg viewBox="0 0 440 380" className={className} aria-hidden="true">
      <defs><linearGradient id="foxBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fb923c" /><stop offset="100%" stopColor="#ea580c" /></linearGradient></defs>
      <ellipse cx="220" cy="200" rx="200" ry="170" fill="#f97316" opacity="0.08" /><path d="M62 22 L164 108 L50 158 Z" fill="url(#foxBody)" /><path d="M88 58 L144 106 L74 132 Z" fill="#7c2d12" /><path d="M378 22 L276 108 L390 158 Z" fill="url(#foxBody)" /><path d="M352 58 L296 106 L366 132 Z" fill="#7c2d12" /><path d="M52 160 C122 92 318 92 388 160 L220 352 Z" fill="url(#foxBody)" /><path d="M62 170 L140 182 L112 242 Z" fill="#fafafa" opacity="0.9" /><path d="M378 170 L300 182 L328 242 Z" fill="#fafafa" opacity="0.9" /><path d="M220 352 L152 252 Q220 216 288 252 Z" fill="#fafafa" /><circle cx="152" cy="204" r="14" fill="#18181b" /><circle cx="288" cy="204" r="14" fill="#18181b" /><circle cx="156" cy="199" r="4" fill="#fafafa" /><circle cx="292" cy="199" r="4" fill="#fafafa" /><path d="M220 322 L196 292 Q220 280 244 292 Z" fill="#18181b" />
    </svg>
  );
}