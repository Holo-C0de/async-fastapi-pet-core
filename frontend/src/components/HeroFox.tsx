interface HeroFoxProps {
  className?: string;
  /** Новогодняя версия — в шапке Санты */
  santa?: boolean;
}
export default function HeroFox({ className = '', santa = false }: HeroFoxProps) {
  return (
    <svg viewBox="0 0 440 380" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="foxBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fb923c" /><stop offset="100%" stopColor="#ea580c" /></linearGradient>
        <linearGradient id="foxHat" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#E11D48" /><stop offset="100%" stopColor="#9F1239" /></linearGradient>
        <radialGradient id="foxPom" cx="38%" cy="32%" r="80%"><stop offset="0%" stopColor="#FFFFFF" /><stop offset="100%" stopColor="#E7D7CB" /></radialGradient>
      </defs>
      <ellipse cx="220" cy="200" rx="200" ry="170" fill="#f97316" opacity="0.08" /><path d="M62 22 L164 108 L50 158 Z" fill="url(#foxBody)" /><path d="M88 58 L144 106 L74 132 Z" fill="#7c2d12" /><path d="M378 22 L276 108 L390 158 Z" fill="url(#foxBody)" /><path d="M352 58 L296 106 L366 132 Z" fill="#7c2d12" /><path d="M52 160 C122 92 318 92 388 160 L220 352 Z" fill="url(#foxBody)" /><path d="M62 170 L140 182 L112 242 Z" fill="#fafafa" opacity="0.9" /><path d="M378 170 L300 182 L328 242 Z" fill="#fafafa" opacity="0.9" /><path d="M220 352 L152 252 Q220 216 288 252 Z" fill="#fafafa" /><circle cx="152" cy="204" r="14" fill="#18181b" /><circle cx="288" cy="204" r="14" fill="#18181b" /><circle cx="156" cy="199" r="4" fill="#fafafa" /><circle cx="292" cy="199" r="4" fill="#fafafa" /><path d="M220 322 L196 292 Q220 280 244 292 Z" fill="#18181b" />
      {santa && (
        <g>
          {/* Шапка Санты */}
          <path d="M 170 116 C 184 56 238 26 292 34 C 306 36 310 48 301 55 C 270 60 254 76 246 100 Z" fill="url(#foxHat)" />
          {/* Тень на шапке справа */}
          <path d="M 250 30 C 272 28 288 30 296 34 C 304 38 306 47 300 52 C 286 55 272 58 260 61 Z" fill="#7F0F30" opacity="0.3" />
          {/* Отворот */}
          <path d="M 166 120 C 198 110 226 104 252 101" fill="none" stroke="#E7D5C8" strokeWidth="20" strokeLinecap="round" />
          <path d="M 166 115 C 198 105 226 99 252 96" fill="none" stroke="#FFF6EE" strokeWidth="18" strokeLinecap="round" />
          {/* Помпон */}
          <circle cx="301" cy="44" r="13" fill="url(#foxPom)" />
          <circle cx="296" cy="39" r="4" fill="#FFFFFF" opacity="0.9" />
        </g>
      )}
    </svg>
  );
}
