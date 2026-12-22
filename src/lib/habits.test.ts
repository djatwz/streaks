import { describe, expect, it } from 'vitest';
import { parseAppData } from './data';
import { rangeKeys } from './dates';
import {
  bestHabit,
  completionRate,
  computeStreak,
  isDueOn,
  isScheduledDay,
  overallRate,
  todayProgress,
  weeklyCounts,
  type Entries,
} from './habits';
import type { Habit, Schedule } from './types';

// Calendar reference (June 2024): Mon 3, Tue 4, Wed 5, Thu 6, Fri 7, Sat 8, Sun 9, Mon 10 …

function habit(schedule: Schedule, extra: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Test',
    color: 'coral',
    icon: 'book',
    schedule,
    target: 1,
    reminder: null,
    archived: false,
    createdAt: '2024-06-01',
    ...extra,
  };
}

function done(...keys: string[]): Entries {
  return Object.fromEntries(keys.map((k) => [k, 1]));
}

const MWF: Schedule = { kind: 'weekdays', days: [1, 3, 5] };

describe('schedules', () => {
  it('daily is scheduled every day', () => {
    expect(rangeKeys('2024-06-03', '2024-06-09').every((k) => isScheduledDay({ kind: 'daily' }, k))).toBe(true);
  });

  it('weekdays only on the chosen days', () => {
    const on = rangeKeys('2024-06-03', '2024-06-09').filter((k) => isScheduledDay(MWF, k));
    expect(on).toEqual(['2024-06-03', '2024-06-05', '2024-06-07']);
  });

  it('perWeek is due until the weekly goal is met', () => {
    const h = habit({ kind: 'perWeek', times: 2 });
    const e = done('2024-06-03', '2024-06-04');
    expect(isDueOn(h, e, '2024-06-04', 1)).toBe(true); // completed that day -> still shown as due/done
    expect(isDueOn(h, e, '2024-06-05', 1)).toBe(false); // goal met for the week
    expect(isDueOn(h, e, '2024-06-10', 1)).toBe(true); // new week
  });
});

describe('daily streaks', () => {
  const h = habit({ kind: 'daily' });

  it('counts consecutive days ending today', () => {
    const e = done('2024-06-01', '2024-06-02', '2024-06-03');
    expect(computeStreak(h, e, '2024-06-03', 1)).toEqual({ current: 3, best: 3, unit: 'day' });
  });

  it('an unfinished today does not break the streak', () => {
    const e = done('2024-06-01', '2024-06-02');
    expect(computeStreak(h, e, '2024-06-03', 1).current).toBe(2);
  });

  it('a missed yesterday breaks the streak but keeps the best', () => {
    const e = done('2024-06-01', '2024-06-02', '2024-06-03', '2024-06-05');
    const s = computeStreak(h, e, '2024-06-05', 1);
    expect(s.current).toBe(1);
    expect(s.best).toBe(3);
  });

  it('is zero with no history', () => {
    expect(computeStreak(h, {}, '2024-06-05', 1)).toEqual({ current: 0, best: 0, unit: 'day' });
  });

  it('respects a count target (partial days do not count)', () => {
    const w = habit({ kind: 'daily' }, { target: 8 });
    const e: Entries = { '2024-06-01': 8, '2024-06-02': 9, '2024-06-03': 5 };
    expect(computeStreak(w, e, '2024-06-03', 1).current).toBe(2); // today partial: still in play
    expect(computeStreak(w, e, '2024-06-04', 1).current).toBe(0); // yesterday partial: broken
  });

  it('back-filled entries before creation count', () => {
    const e = done('2024-05-30', '2024-05-31', '2024-06-01');
    expect(computeStreak(h, e, '2024-06-01', 1).current).toBe(3);
  });

  it('spans DST changes without double-counting or skipping', () => {
    const d = habit({ kind: 'daily' }, { createdAt: '2024-03-08' });
    const e = done(...rangeKeys('2024-03-08', '2024-03-12'), ...rangeKeys('2024-10-25', '2024-10-29'));
    expect(computeStreak(d, e, '2024-03-12', 1).current).toBe(5);
    expect(computeStreak(d, e, '2024-10-29', 1).current).toBe(5);
  });
});

describe('weekday streaks', () => {
  const h = habit(MWF);

  it('non-scheduled days do not break the streak', () => {
    // Mon, Wed, Fri done; Sat/Sun/Tue/Thu skipped. Today = next Monday, not yet done.
    const e = done('2024-06-03', '2024-06-05', '2024-06-07');
    expect(computeStreak(h, e, '2024-06-10', 1).current).toBe(3);
    expect(computeStreak(h, e, '2024-06-09', 1).current).toBe(3);
  });

  it('a missed scheduled day breaks it', () => {
    const e = done('2024-06-03', '2024-06-07', '2024-06-10');
    const s = computeStreak(h, e, '2024-06-10', 1);
    expect(s.current).toBe(2); // Wed 5 missed
    expect(s.best).toBe(2);
  });

  it('doing it on an off day neither helps nor hurts', () => {
    const e = done('2024-06-03', '2024-06-04', '2024-06-05');
    expect(computeStreak(h, e, '2024-06-06', 1).current).toBe(2);
  });
});

describe('X times per week', () => {
  const h = habit({ kind: 'perWeek', times: 3 }, { createdAt: '2024-06-03' });

  it('counts consecutive weeks meeting the goal', () => {
    const e = done('2024-06-03', '2024-06-05', '2024-06-08', '2024-06-11', '2024-06-12', '2024-06-16');
    expect(computeStreak(h, e, '2024-06-17', 1)).toEqual({ current: 2, best: 2, unit: 'week' });
  });

  it('the current week does not break the streak until it ends', () => {
    const e = done('2024-06-03', '2024-06-05', '2024-06-08', '2024-06-10');
    expect(computeStreak(h, e, '2024-06-12', 1).current).toBe(1);
  });

  it('a short week breaks the streak', () => {
    const e = done('2024-06-03', '2024-06-05', '2024-06-08', '2024-06-11', '2024-06-17', '2024-06-18', '2024-06-19');
    const s = computeStreak(h, e, '2024-06-24', 1);
    expect(s.current).toBe(1);
    expect(s.best).toBe(1);
  });

  it('week boundaries follow the week start', () => {
    // Sun 9 + Mon 10 + Tue 11: one Sunday-start week, but split across two Monday-start weeks.
    const e = done('2024-06-09', '2024-06-10', '2024-06-11');
    expect(computeStreak(h, e, '2024-06-11', 0).current).toBe(1);
    expect(computeStreak(h, e, '2024-06-11', 1).current).toBe(0);
  });

  it('completion rate never penalises the running week', () => {
    const e = done('2024-06-10');
    expect(completionRate(h, e, '2024-06-10', '2024-06-11', 1)).toBe(1);
    // A full past week with 2/3
    const e2 = done('2024-06-03', '2024-06-04');
    expect(completionRate(h, e2, '2024-06-03', '2024-06-10', 1)).toBeCloseTo(2 / 3);
  });
});

describe('rates and progress', () => {
  it('daily completion rate ignores an unfinished today', () => {
    const h = habit({ kind: 'daily' });
    const e = done('2024-06-01', '2024-06-03');
    expect(completionRate(h, e, '2024-06-01', '2024-06-04', 1)).toBeCloseTo(2 / 3);
    expect(completionRate(h, { ...e, '2024-06-04': 1 }, '2024-06-01', '2024-06-04', 1)).toBe(0.75);
  });

  it('weekday rate counts only scheduled days', () => {
    const h = habit(MWF, { createdAt: '2024-06-03' });
    const e = done('2024-06-03', '2024-06-05');
    expect(completionRate(h, e, '2024-06-01', '2024-06-09', 1)).toBeCloseTo(2 / 3);
  });

  it('returns null before anything is expected', () => {
    const h = habit({ kind: 'daily' }, { createdAt: '2024-06-10' });
    expect(completionRate(h, {}, '2024-06-01', '2024-06-09', 1)).toBeNull();
  });

  it('weekly counts per week, oldest first', () => {
    const h = habit({ kind: 'daily' });
    const e = done('2024-06-03', '2024-06-04', '2024-06-10');
    const w = weeklyCounts(h, e, '2024-06-11', 1, 3);
    expect(w.map((x) => x.start)).toEqual(['2024-05-27', '2024-06-03', '2024-06-10']);
    expect(w.map((x) => x.done)).toEqual([0, 2, 1]);
    expect(w[0]?.goal).toBe(7);
  });

  it('today progress gives partial credit and skips off days / archived', () => {
    const water = habit({ kind: 'daily' }, { id: 'w', target: 8 });
    const read = habit({ kind: 'daily' }, { id: 'r' });
    const gym = habit(MWF, { id: 'g' }); // Tue: not due
    const old = habit({ kind: 'daily' }, { id: 'o', archived: true });
    const log = { w: { '2024-06-04': 4 }, r: { '2024-06-04': 1 } };
    const p = todayProgress([water, read, gym, old], log, '2024-06-04', 1);
    expect(p.total).toBe(2);
    expect(p.done).toBe(1);
    expect(p.fraction).toBeCloseTo(0.75);
  });

  it('overall rate and best habit', () => {
    const a = habit({ kind: 'daily' }, { id: 'a', createdAt: '2024-06-01' });
    const b = habit({ kind: 'daily' }, { id: 'b', createdAt: '2024-06-01' });
    const log = { a: done(...rangeKeys('2024-06-01', '2024-06-07')), b: done('2024-06-07') };
    expect(overallRate([a, b], log, '2024-06-07', 1)).toBeCloseTo(8 / 14);
    expect(bestHabit([a, b], log, '2024-06-07', 1)?.habit.id).toBe('a');
  });
});

describe('backup parsing', () => {
  it('sanitises imported data', () => {
    const data = parseAppData(
      {
        habits: [
          { id: 'x', name: '  Run  ', color: 'neon', icon: 'run', schedule: { kind: 'perWeek', times: 12 }, target: 0 },
          { id: 'x', name: 'dupe' },
          { id: 'y', name: '' },
        ],
        log: { x: { '2024-06-01': 1, 'bad-key': 3, '2024-06-02': -1 }, zzz: { '2024-06-01': 1 } },
      },
      '2024-06-05',
    );
    expect(data.habits).toHaveLength(1);
    expect(data.habits[0]).toMatchObject({ name: 'Run', color: 'coral', target: 1, schedule: { kind: 'perWeek', times: 7 } });
    expect(data.log).toEqual({ x: { '2024-06-01': 1 } });
  });

  it('rejects garbage', () => {
    expect(() => parseAppData({ foo: 1 }, '2024-06-05')).toThrow();
    expect(() => parseAppData(null, '2024-06-05')).toThrow();
  });
});
