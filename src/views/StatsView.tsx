import { HABIT_COLORS, colorVars } from '../colors';
import { HabitIcon, IconFlame, IconTrophy } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { ProgressRing } from '../components/ProgressRing';
import { addDays } from '../lib/dates';
import { bestHabit, completionRate, computeStreak, overallRate, todayProgress } from '../lib/habits';
import { navigate } from '../router';
import { useStore } from '../store';

export function StatsView() {
  const { data, today, weekStart, t } = useStore();
  const active = data.habits.filter((h) => !h.archived);

  if (active.length === 0) {
    return (
      <section>
        <PageHeader title={t.stats.title} />
        <p className="card p-6 text-center text-muted">{t.stats.none}</p>
      </section>
    );
  }

  const p = todayProgress(data.habits, data.log, today, weekStart);
  const todayPct = Math.round(p.fraction * 100);
  const week = overallRate(data.habits, data.log, today, weekStart, 7);
  const best = bestHabit(data.habits, data.log, today, weekStart);
  const streaks = active.map((h) => ({ h, s: computeStreak(h, data.log[h.id], today, weekStart) }));
  const longest = streaks.reduce<(typeof streaks)[number] | null>((a, b) => (!a || b.s.current > a.s.current ? b : a), null);
  const total = Object.values(data.log).reduce((n, e) => n + Object.values(e).filter((v) => v > 0).length, 0);
  const pct = (v: number | null) => (v === null ? t.stats.noData : `${Math.round(v * 100)}%`);

  return (
    <section>
      <PageHeader title={t.stats.title} />

      <div className="card flex items-center gap-5 p-5">
        <ProgressRing value={p.fraction} size={116} stroke={13} label={t.a11y.progressRing(todayPct)}>
          <span>
            <span className="block font-display text-3xl font-bold leading-none">{todayPct}%</span>
            <span className="text-xs font-semibold text-muted">{t.stats.today}</span>
          </span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold leading-tight">
            {p.total === 0 ? t.today.nothingDue : p.done === p.total ? t.today.allDone : t.today.progress(p.done, p.total)}
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="text-sm font-semibold text-muted">{t.stats.week}</p>
          <p className="mt-1 font-display text-3xl font-bold">{pct(week)}</p>
          <p className="mt-1 text-[12px] leading-snug text-muted">{t.stats.weekHint}</p>
        </div>
        <div className="card p-4">
          <p className="flex items-center gap-1 text-sm font-semibold text-muted"><IconFlame size={15} /> {t.stats.longest}</p>
          <p className="mt-1 font-display text-3xl font-bold">
            {longest ? t.streak.short(longest.s.current, longest.s.unit) : t.stats.noData}
          </p>
          {longest && <p className="mt-1 truncate text-[12px] text-muted">{longest.h.name}</p>}
        </div>
        {best && (
          <button
            type="button"
            onClick={() => navigate(`habit/${best.habit.id}`)}
            style={colorVars(best.habit.color)}
            className="col-span-2 flex items-center gap-4 rounded-[22px] bg-[var(--c)] p-5 text-left text-[var(--c-ink)] shadow-lift"
          >
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/25"><HabitIcon icon={best.habit.icon} size={26} /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 text-sm font-semibold opacity-85"><IconTrophy size={15} /> {t.stats.best}</span>
              <span className="block truncate font-display text-xl font-bold">{best.habit.name}</span>
              <span className="text-sm opacity-85">{t.stats.bestHint(pct(best.rate))}</span>
            </span>
          </button>
        )}
        <div className="card p-4">
          <p className="text-sm font-semibold text-muted">{t.stats.habits}</p>
          <p className="mt-1 font-display text-3xl font-bold">{active.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm font-semibold text-muted">{t.stats.total}</p>
          <p className="mt-1 font-display text-3xl font-bold">{total}</p>
        </div>
      </div>

      <h2 className="label mt-8">{t.stats.perHabit}</h2>
      <ul className="card divide-y divide-line/70">
        {streaks.map(({ h, s }) => {
          const rate = completionRate(h, data.log[h.id], addDays(today, -29), today, weekStart);
          return (
            <li key={h.id}>
              <button type="button" onClick={() => navigate(`habit/${h.id}`)} className="flex w-full items-center gap-3 p-3 text-left">
                <span style={colorVars(h.color)} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--c)] text-[var(--c-ink)]">
                  <HabitIcon icon={h.icon} size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{h.name}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-sunk" aria-hidden="true">
                    <span className="block h-full rounded-full" style={{ width: `${(rate ?? 0) * 100}%`, background: HABIT_COLORS[h.color].base }} />
                  </span>
                </span>
                <span className="w-12 text-right font-display text-sm font-bold">{pct(rate)}</span>
                <span className="flex w-12 items-center justify-end gap-0.5 text-sm text-muted">
                  <IconFlame size={14} />{t.streak.short(s.current, s.unit)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
