import { useState, type FormEvent, type ReactNode } from 'react';
import { HABIT_COLORS, colorVars } from '../colors';
import { HabitIcon, IconCheck, IconMinus, IconPlus } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import type { HabitDraft } from '../lib/data';
import { addDays, keyToLocalDate, orderedWeekdays, startOfWeek } from '../lib/dates';
import { COLOR_KEYS, ICON_KEYS, type Schedule, type Weekday } from '../lib/types';
import { goBack, navigate } from '../router';
import { useStore } from '../store';

function Stepper({ value, min, max, onChange, label, format }: {
  value: number; min: number; max: number; onChange: (n: number) => void; label: string; format: (n: number) => string;
}) {
  const { t } = useStore();
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button type="button" className="icon-btn bg-sunk" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`${t.form.decrease} ${label}`}>
        <IconMinus size={20} />
      </button>
      <output className="min-w-[90px] text-center font-display text-lg font-semibold" aria-live="polite">{format(value)}</output>
      <button type="button" className="icon-btn bg-sunk" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`${t.form.increase} ${label}`}>
        <IconPlus size={20} />
      </button>
    </div>
  );
}

function Field({ label, children, id }: { label: string; children: ReactNode; id?: string }) {
  return (
    <div className="card p-4">
      {id ? <label htmlFor={id} className="label">{label}</label> : <p className="label">{label}</p>}
      {children}
    </div>
  );
}

export function HabitForm({ editId }: { editId?: string }) {
  const { data, t, locale, weekStart, today, addHabits, updateHabit } = useStore();
  const existing = editId ? data.habits.find((h) => h.id === editId) : undefined;
  const [draft, setDraft] = useState<HabitDraft>(() =>
    existing
      ? { name: existing.name, color: existing.color, icon: existing.icon, schedule: existing.schedule, target: existing.target, reminder: existing.reminder }
      : { name: '', color: 'coral', icon: 'heart', schedule: { kind: 'daily' }, target: 1, reminder: null },
  );
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<HabitDraft>) => setDraft((d) => ({ ...d, ...patch }));

  if (editId && !existing) {
    return <p className="card p-6 text-muted">{t.detail.notFound}</p>;
  }

  const s = draft.schedule;
  const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const weekKeys = orderedWeekdays(weekStart).map((wd, i) => ({ wd, key: addDays(startOfWeek(today, weekStart), i) }));

  const setKind = (kind: Schedule['kind']) => {
    if (kind === 'daily') set({ schedule: { kind } });
    if (kind === 'weekdays') set({ schedule: { kind, days: s.kind === 'weekdays' ? s.days : [1, 2, 3, 4, 5] } });
    if (kind === 'perWeek') set({ schedule: { kind, times: s.kind === 'perWeek' ? s.times : 3 } });
  };
  const toggleDay = (wd: Weekday) => {
    if (s.kind !== 'weekdays') return;
    const days = s.days.includes(wd) ? s.days.filter((d) => d !== wd) : [...s.days, wd].sort();
    set({ schedule: { kind: 'weekdays', days } });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) return setError(t.form.nameRequired);
    if (s.kind === 'weekdays' && s.days.length === 0) return setError(t.form.dayRequired);
    const clean = { ...draft, name: name.slice(0, 60) };
    if (existing) {
      updateHabit(existing.id, clean);
      goBack('habits');
    } else {
      addHabits([clean]);
      navigate('today');
    }
  };

  return (
    <form onSubmit={submit} noValidate style={colorVars(draft.color)}>
      <PageHeader title={existing ? t.form.editTitle : t.form.newTitle} back={existing ? 'habits' : 'today'} />

      <div className="mb-4 flex items-center gap-4 rounded-[22px] bg-[var(--c)] p-4 text-[var(--c-ink)] shadow-lift transition-colors" aria-hidden="true">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/25"><HabitIcon icon={draft.icon} size={26} /></span>
        <span className="truncate font-display text-xl font-semibold">{draft.name || t.form.namePlaceholder}</span>
      </div>

      <div className="space-y-3">
        <Field label={t.form.name} id="habit-name">
          <input
            id="habit-name"
            className="input"
            value={draft.name}
            maxLength={60}
            autoComplete="off"
            placeholder={t.form.namePlaceholder}
            onChange={(e) => { set({ name: e.target.value }); setError(null); }}
            aria-invalid={error === t.form.nameRequired}
            autoFocus={!existing}
          />
        </Field>

        <Field label={t.form.color}>
          <div className="grid grid-cols-8 gap-2" role="radiogroup" aria-label={t.form.color}>
            {COLOR_KEYS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={draft.color === c}
                aria-label={t.colors[c]}
                onClick={() => set({ color: c })}
                className="grid aspect-square place-items-center rounded-full transition active:scale-90"
                style={{ background: HABIT_COLORS[c].base, color: HABIT_COLORS[c].ink, boxShadow: draft.color === c ? '0 0 0 3px rgb(var(--card)), 0 0 0 5px ' + HABIT_COLORS[c].base : undefined }}
              >
                {draft.color === c && <IconCheck size={18} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </Field>

        <Field label={t.form.icon}>
          <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label={t.form.icon}>
            {ICON_KEYS.map((ic) => (
              <button
                key={ic}
                type="button"
                role="radio"
                aria-checked={draft.icon === ic}
                aria-label={t.icons[ic]}
                title={t.icons[ic]}
                onClick={() => set({ icon: ic })}
                className={`grid aspect-square place-items-center rounded-xl transition active:scale-90 ${draft.icon === ic ? 'bg-[var(--c)] text-[var(--c-ink)]' : 'text-ink/70 hover:bg-sunk'}`}
              >
                <HabitIcon icon={ic} size={22} />
              </button>
            ))}
          </div>
        </Field>

        <Field label={t.form.schedule}>
          <div className="grid grid-cols-3 gap-1 rounded-full bg-sunk p-1" role="radiogroup" aria-label={t.form.schedule}>
            {(['daily', 'weekdays', 'perWeek'] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={s.kind === k} onClick={() => setKind(k)}
                className={`min-h-[40px] rounded-full px-2 text-[13px] font-semibold leading-tight transition ${s.kind === k ? 'bg-card text-ink shadow-soft' : 'text-muted'}`}>
                {t.schedule[k]}
              </button>
            ))}
          </div>
          {s.kind === 'weekdays' && (
            <div className="mt-4 grid grid-cols-7 gap-1.5" role="group" aria-label={t.form.days}>
              {weekKeys.map(({ wd, key }) => (
                <button key={wd} type="button" aria-pressed={s.days.includes(wd)} onClick={() => { toggleDay(wd); setError(null); }}
                  className={`min-h-[44px] rounded-xl text-[13px] font-semibold capitalize transition ${s.days.includes(wd) ? 'bg-[var(--c)] text-[var(--c-ink)]' : 'bg-sunk text-muted'}`}>
                  {weekdayFmt.format(keyToLocalDate(key)).replace('.', '')}
                </button>
              ))}
            </div>
          )}
          {s.kind === 'perWeek' && (
            <div className="mt-4 flex justify-center">
              <Stepper value={s.times} min={1} max={7} label={t.form.timesPerWeek} format={(n) => t.schedule.timesPerWeek(n)}
                onChange={(times) => set({ schedule: { kind: 'perWeek', times } })} />
            </div>
          )}
        </Field>

        <Field label={t.form.target}>
          <div className="flex justify-center">
            <Stepper value={draft.target} min={1} max={30} label={t.form.target} format={(n) => t.form.times(n)} onChange={(target) => set({ target })} />
          </div>
          <p className="mt-2 text-center text-[13px] text-muted">{t.form.targetHint}</p>
        </Field>

        <Field label={t.form.reminder} id="habit-reminder">
          <div className="flex items-center gap-3">
            <input id="habit-reminder" type="time" className="input flex-1" value={draft.reminder ?? ''} onChange={(e) => set({ reminder: e.target.value || null })} />
            {draft.reminder && (
              <button type="button" className="btn-ghost" onClick={() => set({ reminder: null })}>{t.form.reminderNone}</button>
            )}
          </div>
          <p className="mt-2 text-[13px] text-muted">{t.form.reminderHint}</p>
        </Field>
      </div>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-[#E5484D]/10 p-3 text-center text-sm font-semibold text-[#D33A40]">{error}</p>}

      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+72px)] mt-6 flex gap-3 md:bottom-4">
        <button type="button" className="btn bg-card text-ink shadow-soft ring-1 ring-line" onClick={() => goBack(existing ? 'habits' : 'today')}>{t.form.cancel}</button>
        <button type="submit" className="btn flex-1 bg-[var(--c)] text-[var(--c-ink)] shadow-lift">{existing ? t.form.save : t.form.create}</button>
      </div>
    </form>
  );
}
