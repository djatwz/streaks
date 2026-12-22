import { useEffect, useRef, type KeyboardEvent } from 'react';
import { HABIT_COLORS } from '../colors';
import { addDays, keyToLocalDate, orderedWeekdays, startOfWeek } from '../lib/dates';
import { countOn, isScheduledDay, type Entries } from '../lib/habits';
import type { DateKey, Habit } from '../lib/types';
import { useStore } from '../store';

const CELL = 16;
const GAP = 4;
const STEP = CELL + GAP;
const LEFT = 2;
const LABEL_W = 22;
const TOP = 20;
const WEEKS = 27; // ~6 months, including the current week

interface Props {
  habit: Habit;
  entries: Entries | undefined;
  onToggle: (key: DateKey) => void;
}

export function Heatmap({ habit, entries, onToggle }: Props) {
  const { today, weekStart, locale, t } = useStore();
  const scroller = useRef<HTMLDivElement>(null);
  const color = HABIT_COLORS[habit.color].base;
  const target = Math.max(1, habit.target);
  const first = addDays(startOfWeek(today, weekStart), -7 * (WEEKS - 1));
  const days = orderedWeekdays(weekStart);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short' });
  const dayFmt = new Intl.DateTimeFormat(locale, { weekday: 'narrow' });
  const fullFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' });

  const width = LEFT + WEEKS * STEP;
  const height = TOP + 7 * STEP;

  const cols = [];
  let lastMonth = -1;
  for (let w = 0; w < WEEKS; w++) {
    const weekKey = addDays(first, 7 * w);
    const weekEnd = keyToLocalDate(addDays(weekKey, 6));
    if (weekEnd.getMonth() !== lastMonth) {
      if (w < WEEKS - 2) {
        cols.push(
          <text key={`m${w}`} x={LEFT + w * STEP} y={12} className="fill-muted" fontSize={11} fontWeight={600}>
            {monthFmt.format(weekEnd)}
          </text>,
        );
      }
      lastMonth = weekEnd.getMonth();
    }
    for (let d = 0; d < 7; d++) {
      const key = addDays(weekKey, d);
      if (key > today) continue;
      const n = countOn(entries, key);
      const frac = Math.min(1, n / target);
      const scheduled = isScheduledDay(habit.schedule, key);
      const isToday = key === today;
      const toggle = () => onToggle(key);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      };
      cols.push(
        <g
          key={key}
          role="button"
          tabIndex={0}
          aria-pressed={frac >= 1}
          aria-label={t.detail.cellLabel(fullFmt.format(keyToLocalDate(key)), n, target)}
          onClick={toggle}
          onKeyDown={onKey}
          className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[rgb(var(--ink))] [&:focus-visible>rect]:stroke-2"
        >
          <title>{t.detail.cellLabel(fullFmt.format(keyToLocalDate(key)), n, target)}</title>
          <rect
            x={LEFT + w * STEP}
            y={TOP + d * STEP}
            width={CELL}
            height={CELL}
            rx={4.5}
            fill={frac > 0 ? color : 'rgb(var(--sunk))'}
            fillOpacity={frac > 0 ? 0.3 + 0.7 * frac : scheduled ? 1 : 0.45}
            stroke={isToday ? 'rgb(var(--ink))' : 'none'}
            strokeWidth={isToday ? 1.5 : 0}
            style={{ transition: 'fill-opacity 250ms' }}
          />
        </g>,
      );
    }
  }

  return (
    <div>
      <div className="flex">
        <svg width={LABEL_W} height={height} className="block shrink-0" aria-hidden="true">
          {days.map((wd, i) =>
            i % 2 === 0 ? (
              <text key={wd} x={0} y={TOP + i * STEP + 12} className="fill-muted" fontSize={11} fontWeight={600}>
                {dayFmt.format(keyToLocalDate(addDays(first, i)))}
              </text>
            ) : null,
          )}
        </svg>
        <div ref={scroller} className="min-w-0 flex-1 overflow-x-auto pb-1 [scrollbar-width:thin]">
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block">
            {cols}
          </svg>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-xs text-muted" aria-hidden="true">
        <span>{t.detail.less}</span>
        {[0, 0.34, 0.67, 1].map((f) => (
          <span
            key={f}
            className="inline-block h-3 w-3 rounded-[3px]"
            style={{ background: f === 0 ? 'rgb(var(--sunk))' : color, opacity: f === 0 ? 1 : 0.3 + 0.7 * f }}
          />
        ))}
        <span>{t.detail.more}</span>
      </div>
    </div>
  );
}
