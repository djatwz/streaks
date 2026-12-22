import { useState, type MouseEvent } from 'react';
import { colorVars } from '../colors';
import { computeStreak, countOn, doneInWeekThrough, isDoneOn } from '../lib/habits';
import type { Habit } from '../lib/types';
import { navigate } from '../router';
import { useStore } from '../store';
import { HabitIcon, IconCheck, IconFlame, IconMinus } from './Icons';

export function haptic(pattern: number | number[] = 12): void {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    /* unsupported */
  }
}

interface Props {
  habit: Habit;
  dimmed?: boolean;
}

export function HabitCard({ habit, dimmed }: Props) {
  const { data, today, weekStart, setCount, showToast, t } = useStore();
  const entries = data.log[habit.id];
  const count = countOn(entries, today);
  const target = Math.max(1, habit.target);
  const done = isDoneOn(habit, entries, today);
  const streak = computeStreak(habit, entries, today, weekStart);
  const [ripple, setRipple] = useState<{ x: number; y: number; k: number } | null>(null);
  const [popKey, setPopKey] = useState(0);

  const fill = Math.min(1, count / target);

  function onTap(e: MouseEvent<HTMLButtonElement>) {
    const prev = count;
    let next: number;
    if (target === 1) next = done ? 0 : 1;
    else next = count >= target ? 0 : count + 1;
    setCount(habit.id, today, next);

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX ? e.clientX - rect.left : rect.width - 40;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    if (next > prev) {
      setRipple({ x, y, k: Date.now() });
      setPopKey((k) => k + 1);
      haptic(next >= target ? [14, 40, 22] : 10);
    } else {
      haptic(6);
    }

    const undo = () => setCount(habit.id, today, prev);
    if (target === 1) showToast(next ? t.today.marked(habit.name) : t.today.unmarked(habit.name), undo);
    else showToast(t.today.counted(habit.name, next, target), undo);
  }

  function onMinus() {
    const prev = count;
    setCount(habit.id, today, Math.max(0, count - 1));
    haptic(6);
    showToast(t.today.counted(habit.name, Math.max(0, count - 1), target), () => setCount(habit.id, today, prev));
  }

  const parts: string[] = [];
  if (target > 1) parts.push(`${count} / ${target}`);
  if (habit.schedule.kind === 'perWeek') {
    parts.push(t.schedule.thisWeek(doneInWeekThrough(habit, entries, today, weekStart), habit.schedule.times));
  }
  if (parts.length === 0 && !done) parts.push(t.today.tapToCheck);
  const meta = parts.join(' · ');

  const label =
    target > 1
      ? `${habit.name}. ${t.today.counted(habit.name, count, target)}. ${t.today.tapToCount}`
      : `${habit.name}. ${t.today.tapToCheck}`;

  return (
    <div
      style={colorVars(habit.color)}
      className={`card group relative flex items-stretch overflow-hidden transition ${dimmed ? 'opacity-70' : ''}`}
    >
      {/* fill layer: grows with progress, fully colored when done */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-[var(--c)] transition-[width] duration-500 ease-out"
        style={{ width: `${fill * 100}%`, opacity: done ? 1 : 0.22 }}
      />
      <button
        type="button"
        onClick={onTap}
        aria-pressed={target === 1 ? done : undefined}
        aria-label={label}
        className={`relative flex min-h-[84px] flex-1 items-center gap-4 overflow-hidden py-4 pl-4 pr-2 text-left ${
          done ? 'text-[var(--c-ink)]' : ''
        }`}
      >
        {ripple && (
          <span
            key={ripple.k}
            aria-hidden="true"
            className="pointer-events-none absolute h-40 w-40 -translate-x-1/2 -translate-y-1/2 animate-ripple rounded-full bg-[var(--c)]"
            style={{ left: ripple.x, top: ripple.y }}
          />
        )}
        <span
          className={`relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl transition ${
            done ? 'bg-white/25 text-[var(--c-ink)]' : 'bg-[var(--c)] text-[var(--c-ink)]'
          }`}
        >
          <HabitIcon icon={habit.icon} size={26} />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block truncate font-display text-[17px] font-semibold leading-tight">{habit.name}</span>
          <span className={`mt-1 flex items-center gap-2 text-[13px] ${done ? 'opacity-90' : 'text-muted'}`}>
            {streak.current > 0 && (
              <span className="inline-flex items-center gap-0.5 font-semibold">
                <IconFlame size={14} />
                {t.streak.short(streak.current, streak.unit)}
              </span>
            )}
            <span className="truncate">{meta}</span>
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-sm font-bold transition ${
            done ? 'bg-white text-[var(--c)] shadow-soft' : 'ring-2 ring-inset ring-line'
          }`}
        >
          {done ? (
            <span key={popKey} className="animate-pop">
              <IconCheck size={22} strokeWidth={3} />
            </span>
          ) : target > 1 ? (
            <span key={popKey} className={popKey ? 'animate-pop' : ''}>{count}</span>
          ) : null}
        </span>
      </button>
      <div className="relative flex flex-col justify-center gap-1 pr-2">
        {target > 1 && count > 0 && (
          <button type="button" onClick={onMinus} className={`icon-btn h-9 w-9 ${done ? 'text-[var(--c-ink)] hover:bg-white/20' : ''}`} aria-label={`${t.today.decrease}: ${habit.name}`}>
            <IconMinus size={18} />
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate(`habit/${habit.id}`)}
          className={`icon-btn h-9 w-9 ${done ? 'text-[var(--c-ink)] hover:bg-white/20' : ''}`}
          aria-label={`${habit.name}: ${t.detail.history}`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}
