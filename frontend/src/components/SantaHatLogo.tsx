interface SantaHatLogoProps { className?: string; }

/* Логотип «Питомец рядом» — красная шапка Санты (плоский геометрический стиль). */
export default function SantaHatLogo({ className = 'h-8 w-8' }: SantaHatLogoProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Питомец рядом">
      {/* колпак */}
      <path d="M17 40 C19 26 27 13 42 10 C47 9 51 13 49 19 C45 31 36 39 23 42 Z" fill="#DC2626" />
      <path d="M23 42 C36 39 45 31 49 19 C49.6 17 49.4 15 48.4 13.2 C47 27 36 38 23 42 Z" fill="#B91C1C" />
      {/* загнутый кончик */}
      <path d="M44 15 L52 8 C55 11 55 16 51 19 Z" fill="#B91C1C" />
      {/* помпон */}
      <circle cx="53" cy="9" r="5.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      {/* опушка */}
      <rect x="11" y="38" width="36" height="10" rx="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
    </svg>
  );
}
