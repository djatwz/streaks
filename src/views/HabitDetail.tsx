import { colorVars } from '../colors';
import { haptic } from '../components/HabitCard';
import { Heatmap } from '../components/Heatmap';
import { HabitIcon, IconEdit, IconFlame, IconTrophy } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { ProgressRing } from '../components/ProgressRing';
import { WeeklyBars } from '../components/WeeklyBars';
import { HABIT_COLORS } from '../colors';
import { addDays, keyToLocalDate } from '../lib/dates';
import { completionRate, computeStreak, countOn, weeklyCounts } from '../lib/habits';
import type { DateKey, Habit } from '../lib/types';
import { navigate } from '../router';
import { useStore } from '../store';

export function scheduleLabel(h: Habit, t: ReturnType<typeof useStore>['t'], locale: string, today: DateKey): string {
  const s = h.schedule;
  if (s.kind === 'daily') return t.schedule.daily;
  if (s.kind === 'perWeek') return t.schedule.timesPerWeek(s.times);
  const key = (wd: number) => {
    let k = today;
    while (keyToLocalDate(k).getDay() !== wd) k = addDays(k, 1);
    return keyToLocalDate(k);
  };
  const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  return s.days.map((d) => fmt.format(key(d)).replace('.', '')).join(' · ');
}

export function HabitDetail({ id }: { id: string }) {
  const { data, today, weekStart, locale, t, setCount, showToast } = useStore();
  const habit = data.habits.find((h) => h.id === id);
  if (!habit) {
    return (
      <section>
        <PageHeader title={t.appName} back="today" />
        <p className="card p-6 text-muted">{t.detail.notFound}</p>
      </section>
    );
  }
  const entries = data.log[habit.id];
  const streak = computeStreak(habit, entries, today, weekStart);
  const rate = completionRate(habit, entries, addDays(today, -182), today, weekStart);
  const bars = weeklyCounts(habit, entries, today, weekStart, 12);
  const target = Math.max(1, habit.target);
  const fmtStreak = (n: number) => (streak.unit === 'day' ? t.streak.days(n) : t.streak.weeks(n));
  const dateFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' });

  const toggle = (key: DateKey) => {
    const prev = countOn(entries, key);
    const next = prev >= target ? 0 : target;
    setCount(habit.id, key, next);
    haptic(8);
    const label = t.detail.cellLabel(dateFmt.format(keyToLocalDate(key)), next, target);
    showToast(label, () => setCount(habit.id, key, prev));
  };

  const pct = rate === null ? null : Math.round(rate * 100);

  return (
    <section style={colorVars(habit.color)}>
      <PageHeader
        title={habit.name}
        eyebrow={scheduleLabel(habit, t, locale, today) + (target > 1 ? ` · ${t.form.times(target)}` : '')}
        back="today"
        actions={
          <button type="button" className="icon-btn bg-card shadow-soft" onClick={() => navigate(`edit/${habit.id}`)} aria-label={t.detail.edit}>
            <IconEdit size={20} />
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2 flex items-center gap-4 rounded-[22px] bg-[var(--c)] p-5 text-[var(--c-ink)] shadow-lift">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/25"><HabitIcon icon={habit.icon} size={30} /></span>
          <div>
            <p className="text-sm font-semibold opacity-85">{t.streak.current}</p>
            <p className="font-display text-[34px] font-bold leading-none">{fmtStreak(streak.current)}</p>
          </div>
          <IconFlame size={40} className="ml-auto opacity-40" />
        </div>
        <div className="card p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-muted"><IconTrophy size={16} /> {t.streak.best}</p>
          <p className="mt-1 font-display text-2xl font-bold">{fmtStreak(streak.best)}</p>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <ProgressRing value={rate ?? 0} size={52} stroke={6} color={HABIT_COLORS[habit.color].base} label={`${t.detail.rate}: ${pct ?? 0}%`} />
          <div>
            <p className="text-sm font-semibold text-muted">{t.detail.rate}</p>
            <p className="font-display text-2xl font-bold">{pct === null ? t.stats.noData : `${pct}%`}</p>
          </div>
        </div>
      </div>

      <div className="card mt-3 p-4">
        <h2 className="text-lg font-semibold">{t.detail.history}</h2>
        <p className="mb-3 text-[13px] text-muted">{t.detail.historyHint}</p>
        <Heatmap habit={habit} entries={entries} onToggle={toggle} />
      </div>

      <div className="card mt-3 p-4">
        <h2 className="text-lg font-semibold">{t.detail.weekly}</h2>
        <p className="mb-3 text-[13px] text-muted">{t.detail.weeklyHint}</p>
        <WeeklyBars bars={bars} color={habit.color} />
      </div>
    </section>
  );
}
