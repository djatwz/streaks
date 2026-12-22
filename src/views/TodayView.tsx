import { HabitCard } from '../components/HabitCard';
import { IconPlus } from '../components/Icons';
import { ProgressRing } from '../components/ProgressRing';
import { PageHeader } from '../components/PageHeader';
import { keyToLocalDate } from '../lib/dates';
import { isDueOn, todayProgress } from '../lib/habits';
import { navigate } from '../router';
import { useStore } from '../store';

export function TodayView() {
  const { data, today, weekStart, locale, t } = useStore();
  const active = data.habits.filter((h) => !h.archived);
  const due = active.filter((h) => isDueOn(h, data.log[h.id], today, weekStart));
  const rest = active.filter((h) => !due.includes(h));
  const p = todayProgress(data.habits, data.log, today, weekStart);
  const pct = Math.round(p.fraction * 100);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t.greeting.morning : hour < 19 ? t.greeting.afternoon : t.greeting.evening;
  const dateLabel = new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(keyToLocalDate(today));

  return (
    <section>
      <PageHeader
        eyebrow={dateLabel}
        title={greeting}
        actions={
          active.length > 0 && (
            <ProgressRing value={p.fraction} size={58} stroke={7} label={t.a11y.progressRing(pct)}>
              <span className="font-display text-sm font-bold">{pct}%</span>
            </ProgressRing>
          )
        }
      />

      {active.length === 0 ? (
        <div className="card flex flex-col items-center gap-4 p-8 text-center">
          <p className="text-muted">{t.today.empty}</p>
          <button type="button" className="btn-primary" onClick={() => navigate('new')}>
            <IconPlus size={20} /> {t.today.emptyCta}
          </button>
        </div>
      ) : (
        <>
          <p className="mb-4 text-[15px] font-medium text-muted" aria-live="polite">
            {p.total === 0 ? t.today.nothingDue : p.done === p.total ? t.today.allDone : t.today.progress(p.done, p.total)}
          </p>
          <ul className="space-y-3">
            {due.map((h, i) => (
              <li key={h.id} className="animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
                <HabitCard habit={h} />
              </li>
            ))}
          </ul>
          {rest.length > 0 && (
            <>
              <h2 className="label mt-8">{t.today.notToday}</h2>
              <ul className="space-y-3">
                {rest.map((h) => (
                  <li key={h.id}>
                    <HabitCard habit={h} dimmed />
                  </li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            onClick={() => navigate('new')}
            className="mt-4 flex min-h-[60px] w-full items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-line font-display font-semibold text-muted transition hover:border-muted hover:text-ink"
          >
            <IconPlus size={20} /> {t.today.addHabit}
          </button>
        </>
      )}
    </section>
  );
}
