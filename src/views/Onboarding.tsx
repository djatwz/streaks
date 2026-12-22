import { useState } from 'react';
import { colorVars } from '../colors';
import { HabitIcon, IconCheck } from '../components/Icons';
import { SUGGESTIONS } from '../lib/data';
import { useStore } from '../store';
import { navigate } from '../router';

const PICKS = SUGGESTIONS.slice(0, 3);

export function Onboarding() {
  const { t, addHabits, updateSettings } = useStore();
  const [selected, setSelected] = useState<Set<string>>(() => new Set(PICKS.map((s) => s.key)));

  const toggle = (k: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const add = () => {
    addHabits(PICKS.filter((s) => selected.has(s.key)).map((s) => ({ ...s.draft, name: t.suggestions[s.key] })));
    updateSettings({ onboarded: true });
    navigate('today');
  };

  const custom = () => {
    updateSettings({ onboarded: true });
    navigate('new');
  };

  const allSelected = selected.size === PICKS.length;

  return (
    <section className="mx-auto flex min-h-[80dvh] max-w-md flex-col justify-center py-8">
      <div className="mb-8 flex gap-2" aria-hidden="true">
        {(['coral', 'amber', 'mint', 'sky', 'cobalt'] as const).map((c, i) => (
          <span key={c} style={{ ...colorVars(c), animationDelay: `${i * 70}ms` }} className="h-3 w-10 animate-pop rounded-full bg-[var(--c)]" />
        ))}
      </div>
      <h1 className="text-[40px] font-bold leading-[1.05]">{t.onboarding.title}</h1>
      <p className="mt-3 text-[17px] leading-relaxed text-muted">{t.onboarding.body}</p>

      <h2 className="label mt-10">{t.onboarding.pick}</h2>
      <ul className="space-y-3">
        {PICKS.map((s, i) => {
          const on = selected.has(s.key);
          return (
            <li key={s.key} className="animate-rise" style={{ animationDelay: `${120 + i * 80}ms` }}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(s.key)}
                style={colorVars(s.draft.color)}
                className={`card flex w-full items-center gap-4 p-4 text-left transition ${on ? 'ring-2 ring-[var(--c)]' : 'opacity-70'}`}
              >
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--c)] text-[var(--c-ink)]">
                  <HabitIcon icon={s.draft.icon} size={26} />
                </span>
                <span className="flex-1">
                  <span className="block font-display text-[17px] font-semibold">{t.suggestions[s.key]}</span>
                  <span className="text-sm text-muted">
                    {s.draft.schedule.kind === 'perWeek'
                      ? t.schedule.timesPerWeek(s.draft.schedule.times)
                      : s.draft.target > 1
                        ? `${t.schedule.daily} · ${t.form.times(s.draft.target)}`
                        : t.schedule.daily}
                  </span>
                </span>
                <span
                  className={`grid h-8 w-8 place-items-center rounded-full transition ${on ? 'bg-[var(--c)] text-[var(--c-ink)]' : 'ring-2 ring-inset ring-line'}`}
                  aria-hidden="true"
                >
                  {on && <IconCheck size={18} strokeWidth={3} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-col gap-3">
        <button type="button" className="btn-primary min-h-[54px] text-[16px]" onClick={add} disabled={selected.size === 0}>
          {allSelected ? t.onboarding.addAll : t.onboarding.addSelected(selected.size)}
        </button>
        <button type="button" className="btn text-muted hover:text-ink" onClick={custom}>
          {t.onboarding.custom}
        </button>
      </div>
    </section>
  );
}
