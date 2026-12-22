import { HABIT_COLORS } from '../colors';
import { keyToLocalDate } from '../lib/dates';
import type { WeekBar } from '../lib/habits';
import type { ColorKey } from '../lib/types';
import { useStore } from '../store';

interface Props {
  bars: WeekBar[];
  color: ColorKey;
}

/** Hand-rolled SVG bar chart: completed days per week with a dashed goal line. */
export function WeeklyBars({ bars, color }: Props) {
  const { locale, t } = useStore();
  const W = 340;
  const H = 150;
  const top = 14;
  const bottom = 22;
  const plotH = H - top - bottom;
  const max = 7;
  const goal = bars[0]?.goal ?? 7;
  const slot = W / bars.length;
  const barW = Math.min(18, slot * 0.58);
  const fill = HABIT_COLORS[color].base;
  const fmt = new Intl.DateTimeFormat(locale, { month: 'numeric', day: 'numeric' });
  const y = (v: number) => top + plotH - (v / max) * plotH;

  const summary = bars.map((b) => `${fmt.format(keyToLocalDate(b.start))}: ${b.done}/${b.goal}`).join(', ');

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`${t.detail.weeklyHint}. ${summary}`}>
        <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke="rgb(var(--line))" strokeWidth={1} />
        {bars.map((b, i) => {
          const cx = slot * i + slot / 2;
          const h = Math.max(b.done > 0 ? 4 : 0, y(0) - y(b.done));
          const met = b.done >= b.goal;
          const last = i === bars.length - 1;
          return (
            <g key={b.start}>
              <rect x={cx - barW / 2} y={top} width={barW} height={plotH} rx={barW / 2} fill="rgb(var(--sunk))" opacity={0.7} />
              {h > 0 && (
                <rect
                  x={cx - barW / 2}
                  y={y(0) - h}
                  width={barW}
                  height={h}
                  rx={Math.min(barW / 2, h / 2)}
                  fill={fill}
                  fillOpacity={met ? 1 : 0.55}
                />
              )}
              {b.done > 0 && (
                <text x={cx} y={y(0) - h - 4} textAnchor="middle" fontSize={10} fontWeight={700} className="fill-ink">
                  {b.done}
                </text>
              )}
              {(i % 3 === 0 || last) && (
                <text x={cx} y={H - 6} textAnchor="middle" fontSize={10} className="fill-muted" fontWeight={last ? 700 : 500}>
                  {fmt.format(keyToLocalDate(b.start))}
                </text>
              )}
            </g>
          );
        })}
        <line
          x1={0}
          x2={W}
          y1={y(goal)}
          y2={y(goal)}
          stroke="rgb(var(--ink))"
          strokeOpacity={0.45}
          strokeDasharray="4 4"
          strokeWidth={1.2}
        />
        <text x={W - 2} y={y(goal) - 4} textAnchor="end" fontSize={10} fontWeight={700} className="fill-muted">
          {t.detail.goal} {goal}
        </text>
      </svg>
    </figure>
  );
}
