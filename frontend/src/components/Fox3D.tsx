import { useState } from 'react';

interface Fox3DProps {
  className?: string;
  /** Новогодняя версия — в шапке Санты */
  santa?: boolean;
}

/**
 * Объёмная 3D-лиса (чиби-маскот): мягкие градиенты, глянцевые глаза,
 * пушистый хвост с белым кончиком. Опционально — шапка Санты.
 */
export default function Fox3D({ className = '', santa = false }: Fox3DProps) {
  const [uid] = useState(() => Math.random().toString(36).slice(2, 8));
  const id = (name: string) => `${name}-${uid}`;
  const url = (name: string) => `url(#${id(name)})`;

  return (
    <svg viewBox="0 0 440 480" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={id('body')} cx="38%" cy="28%" r="85%">
          <stop offset="0%" stopColor="#FFC07A" />
          <stop offset="45%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#D9560E" />
        </radialGradient>
        <radialGradient id={id('head')} cx="36%" cy="26%" r="90%">
          <stop offset="0%" stopColor="#FFCE8A" />
          <stop offset="45%" stopColor="#F98426" />
          <stop offset="100%" stopColor="#D6540C" />
        </radialGradient>
        <radialGradient id={id('chest')} cx="50%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F1E6DC" />
        </radialGradient>
        <radialGradient id={id('muzzle')} cx="50%" cy="30%" r="85%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EDDFD3" />
        </radialGradient>
        <linearGradient id={id('leg')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#B3400A" />
        </linearGradient>
        <linearGradient id={id('tail')} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#E8641B" />
          <stop offset="100%" stopColor="#FB923C" />
        </linearGradient>
        <radialGradient id={id('eye')} cx="40%" cy="32%" r="80%">
          <stop offset="0%" stopColor="#8A4514" />
          <stop offset="55%" stopColor="#4A2408" />
          <stop offset="100%" stopColor="#1F0E03" />
        </radialGradient>
        <radialGradient id={id('shadow')} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1C1917" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#1C1917" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('pom')} cx="38%" cy="32%" r="80%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E7D7CB" />
        </radialGradient>
        <linearGradient id={id('hat')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
      </defs>

      {/* Тень на земле */}
      <ellipse cx="220" cy="452" rx="150" ry="22" fill={url('shadow')} />

      {/* Хвост */}
      <path
        d="M 298 400 C 378 392 396 306 350 260"
        fill="none"
        stroke={url('tail')}
        strokeWidth="48"
        strokeLinecap="round"
      />
      <circle cx="350" cy="260" r="26" fill="#FFF7EF" />
      <circle cx="344" cy="254" r="9" fill="#FFFFFF" opacity="0.8" />

      {/* Тело */}
      <path
        d="M 220 190 C 285 190 305 250 302 320 C 299 390 268 428 220 428 C 172 428 141 390 138 320 C 135 250 155 190 220 190 Z"
        fill={url('body')}
      />
      {/* Грудка */}
      <path
        d="M 220 235 C 258 235 274 285 271 345 C 268 402 246 424 220 424 C 194 424 172 402 169 345 C 166 285 182 235 220 235 Z"
        fill={url('chest')}
      />

      {/* Лапы */}
      <rect x="180" y="352" width="28" height="72" rx="14" fill={url('leg')} />
      <rect x="232" y="352" width="28" height="72" rx="14" fill={url('leg')} />
      <ellipse cx="194" cy="428" rx="18" ry="9" fill="#7C2D12" />
      <ellipse cx="246" cy="428" rx="18" ry="9" fill="#7C2D12" />

      {/* Уши */}
      <path d="M 152 78 C 142 46 140 26 148 14 C 161 22 183 42 193 62 Z" fill={url('head')} />
      <path d="M 157 66 C 152 48 151 34 155 26 C 163 33 176 46 183 58 Z" fill="#6B2A0C" />
      <path d="M 288 78 C 298 46 300 26 292 14 C 279 22 257 42 247 62 Z" fill={url('head')} />
      <path d="M 283 66 C 288 48 289 34 285 26 C 277 33 264 46 257 58 Z" fill="#6B2A0C" />

      {/* Щёчки-шерстка */}
      <path d="M 122 168 L 92 196 L 126 214 Z" fill="#E8641B" />
      <path d="M 128 182 L 106 198 L 132 210 Z" fill="#FFF7EF" />
      <path d="M 318 168 L 348 196 L 314 214 Z" fill="#E8641B" />
      <path d="M 312 182 L 334 198 L 308 210 Z" fill="#FFF7EF" />

      {/* Голова */}
      <path
        d="M 220 52 C 292 52 330 104 326 162 C 322 216 278 252 220 252 C 162 252 118 216 114 162 C 110 104 148 52 220 52 Z"
        fill={url('head')}
      />
      {/* Блик сверху для объёма */}
      <ellipse cx="184" cy="82" rx="44" ry="15" fill="#FFFFFF" opacity="0.16" transform="rotate(-16 184 82)" />

      {/* Белая проточка на лбу */}
      <path d="M 220 116 C 233 140 233 176 222 200 C 219 206 214 206 212 200 C 205 176 206 140 220 116 Z" fill="#FFF7EF" opacity="0.9" />

      {/* Глазницы (глубина) */}
      <ellipse cx="166" cy="150" rx="21" ry="23" fill="#B84E0C" opacity="0.45" />
      <ellipse cx="274" cy="150" rx="21" ry="23" fill="#B84E0C" opacity="0.45" />

      {/* Морда */}
      <path
        d="M 220 168 C 252 168 270 190 266 216 C 262 240 244 250 220 250 C 196 250 178 240 174 216 C 170 190 188 168 220 168 Z"
        fill={url('muzzle')}
      />

      {/* Глаза */}
      <circle cx="166" cy="150" r="17" fill={url('eye')} />
      <circle cx="166" cy="150" r="9" fill="#120A04" />
      <circle cx="161" cy="144" r="5" fill="#FFFFFF" opacity="0.95" />
      <circle cx="171" cy="155" r="2.4" fill="#FFFFFF" opacity="0.6" />
      <circle cx="274" cy="150" r="17" fill={url('eye')} />
      <circle cx="274" cy="150" r="9" fill="#120A04" />
      <circle cx="269" cy="144" r="5" fill="#FFFFFF" opacity="0.95" />
      <circle cx="279" cy="155" r="2.4" fill="#FFFFFF" opacity="0.6" />

      {/* Нос */}
      <path d="M 220 194 C 231 194 237 201 232 209 C 227 216 213 216 208 209 C 203 201 209 194 220 194 Z" fill="#2A160B" />
      <ellipse cx="215" cy="200" rx="3" ry="2" fill="#FFFFFF" opacity="0.65" />

      {/* Улыбка */}
      <path d="M 220 218 C 220 227 213 232 205 230 M 220 218 C 220 227 227 232 235 230" fill="none" stroke="#8A4A22" strokeWidth="3.5" strokeLinecap="round" />

      {/* Точки-виски */}
      <circle cx="196" cy="210" r="1.8" fill="#C9A88F" />
      <circle cx="190" cy="218" r="1.8" fill="#C9A88F" />
      <circle cx="197" cy="224" r="1.8" fill="#C9A88F" />
      <circle cx="244" cy="210" r="1.8" fill="#C9A88F" />
      <circle cx="250" cy="218" r="1.8" fill="#C9A88F" />
      <circle cx="243" cy="224" r="1.8" fill="#C9A88F" />

      {santa && (
        <g>
          {/* Шапка Санты */}
          <path
            d="M 148 80 C 164 26 238 -2 302 14 C 314 17 318 28 311 36 C 266 50 224 62 202 86 Z"
            fill={url('hat')}
          />
          {/* Тень на шапке справа */}
          <path
            d="M 244 6 C 272 8 296 12 305 17 C 312 21 314 29 308 34 C 288 39 268 44 252 49 Z"
            fill="#7F0F30"
            opacity="0.35"
          />
          {/* Отворот */}
          <path d="M 144 86 C 190 72 242 62 288 58" fill="none" stroke="#E7D5C8" strokeWidth="24" strokeLinecap="round" />
          <path d="M 144 82 C 190 68 242 58 288 54" fill="none" stroke="#FFF6EE" strokeWidth="22" strokeLinecap="round" />
          {/* Помпон */}
          <circle cx="314" cy="30" r="17" fill={url('pom')} />
          <circle cx="308" cy="24" r="5" fill="#FFFFFF" opacity="0.9" />
        </g>
      )}
    </svg>
  );
}
