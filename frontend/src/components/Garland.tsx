import { useTheme } from '../lib/ThemeContext';

const BULB_COLORS = ['#EF4444', '#FBBF24', '#22C55E', '#3B82F6', '#A855F7', '#F43F5E'];

/**
 * Новогодняя гирлянда: провисающие нити с цветными лампочками,
 * мягкое мерцание. Фиксирована у верхнего края, не мешает кликам.
 * Показывается только в новогодних темах.
 */
export default function Garland() {
  const { theme } = useTheme();
  if (theme !== 'dark-ny' && theme !== 'light-ny') return null;

  // Провисающие нити (квадратичные кривые) и лампочки на них
  const swags: { path: string; bulbs: Array<[number, number]> }[] = [
    { path: 'M -10 4 Q 150 96 310 12', bulbs: [[75, 38], [152, 52], [228, 42]] },
    { path: 'M 300 12 Q 460 100 620 14', bulbs: [[374, 46], [458, 61], [540, 46]] },
    { path: 'M 610 14 Q 770 100 930 12', bulbs: [[684, 46], [768, 61], [850, 46]] },
    { path: 'M 920 12 Q 1080 96 1210 6', bulbs: [[994, 46], [1072, 58], [1148, 36]] },
  ];

  return (
    <div
      aria-hidden="true"
      className="garland pointer-events-none fixed inset-x-0 top-0 z-[70] select-none"
    >
      <svg viewBox="0 0 1200 110" preserveAspectRatio="none" className="h-16 w-full sm:h-20">
        {swags.map((swag, si) => (
          <g key={si}>
            {/* провод */}
            <path d={swag.path} fill="none" stroke="#15803D" strokeWidth="3" opacity="0.85" />
            <path d={swag.path} fill="none" stroke="#4ADE80" strokeWidth="1.2" opacity="0.6" />
            {/* лампочки */}
            {swag.bulbs.map(([bx, by], bi) => {
              const color = BULB_COLORS[(si * 3 + bi) % BULB_COLORS.length];
              return (
                <g key={bi} className="garland-bulb" style={{ animationDelay: `${(si * 3 + bi) * 0.28}s` }}>
                  {/* цоколь */}
                  <rect x={bx - 3.5} y={by + 2} width="7" height="7" rx="2" fill="#3F3F46" />
                  {/* колба */}
                  <circle cx={bx} cy={by + 15} r="8" fill={color} style={{ filter: `drop-shadow(0 0 7px ${color})` }} />
                  {/* блик */}
                  <circle cx={bx - 2.6} cy={by + 12.4} r="2.4" fill="#FFFFFF" opacity="0.85" />
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}
