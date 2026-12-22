import { addDays, diffDays, maxKey, minKey, rangeKeys, startOfWeek, weekdayOf } from './dates';
import type { DateKey, Habit, Log, Schedule, WeekStart } from './types';

export type Entries = Record<DateKey, number>;

export interface StreakResult {
  current: number;
  best: number;
  /** 'day' for daily / weekday schedules, 'week' for X-times-per-week. */
  unit: 'day' | 'week';
}

/** Is this calendar day one the habit is expected on? (Any day is eligible for perWeek.) */
export function isScheduledDay(schedule: Schedule, key: DateKey): boolean {
  switch (schedule.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return schedule.days.includes(weekdayOf(key));
    case 'perWeek':
      return true;
  }
}

export function countOn(entries: Entries | undefined, key: DateKey): number {
  const v = entries?.[key];
  return typeof v === 'number' && v > 0 ? v : 0;
}

export function isDoneOn(habit: Pick<Habit, 'target'>, entries: Entries | undefined, key: DateKey): boolean {
  return countOn(entries, key) >= Math.max(1, habit.target);
}

/** Earliest day that matters: creation date, or an earlier back-filled entry. */
export function firstActiveKey(habit: Pick<Habit, 'createdAt'>, entries: Entries | undefined): DateKey {
  let first = habit.createdAt;
  if (entries) {
    for (const [k, v] of Object.entries(entries)) if (v > 0 && k < first) first = k;
  }
  return first;
}

/** Number of completed days in the week containing `key`, up to and including `key`. */
export function doneInWeekThrough(
  habit: Pick<Habit, 'target'>,
  entries: Entries | undefined,
  key: DateKey,
  weekStart: WeekStart,
): number {
  let n = 0;
  for (const k of rangeKeys(startOfWeek(key, weekStart), key)) if (isDoneOn(habit, entries, k)) n++;
  return n;
}

/**
 * Should this habit show as "due" on `key`?
 * - daily / weekdays: if it is a scheduled day
 * - perWeek: while the weekly goal is not met yet (or if it was completed that day)
 */
export function isDueOn(habit: Habit, entries: Entries | undefined, key: DateKey, weekStart: WeekStart): boolean {
  const s = habit.schedule;
  if (s.kind !== 'perWeek') return isScheduledDay(s, key);
  if (isDoneOn(habit, entries, key)) return true;
  return doneInWeekThrough(habit, entries, key, weekStart) < s.times;
}

/**
 * Current and best streak.
 *
 * Day schedules: consecutive *scheduled* days completed. Non-scheduled days are
 * skipped (they neither extend nor break a streak). Today, if not yet done,
 * is "still in play" and does not break the current streak.
 *
 * perWeek: consecutive weeks where the weekly goal was met. The current week
 * does not break the streak until it is over.
 */
export function computeStreak(
  habit: Habit,
  entries: Entries | undefined,
  today: DateKey,
  weekStart: WeekStart,
): StreakResult {
  const start = firstActiveKey(habit, entries);
  const s = habit.schedule;

  if (s.kind === 'perWeek') {
    const goal = Math.max(1, Math.min(7, s.times));
    const thisWeek = startOfWeek(today, weekStart);
    let run = 0;
    let best = 0;
    for (let w = startOfWeek(start, weekStart); w <= thisWeek; w = addDays(w, 7)) {
      const done = doneInWeekThrough(habit, entries, w === thisWeek ? today : addDays(w, 6), weekStart);
      if (done >= goal) {
        run++;
        best = Math.max(best, run);
      } else if (w !== thisWeek) {
        run = 0;
      }
    }
    return { current: run, best, unit: 'week' };
  }

  let run = 0;
  let best = 0;
  if (start <= today) {
    for (const k of rangeKeys(start, today)) {
      if (!isScheduledDay(s, k)) continue;
      if (isDoneOn(habit, entries, k)) {
        run++;
        best = Math.max(best, run);
      } else if (k !== today) {
        run = 0;
      }
    }
  }
  return { current: run, best, unit: 'day' };
}

/**
 * Completion rate (0..1) between `from` and `today` inclusive, or null if
 * nothing was expected yet. Today only counts against you once it is over,
 * so an unfinished today never lowers the rate.
 */
export function completionRate(
  habit: Habit,
  entries: Entries | undefined,
  from: DateKey,
  today: DateKey,
  weekStart: WeekStart,
): number | null {
  const start = maxKey(from, firstActiveKey(habit, entries));
  if (start > today) return null;
  const s = habit.schedule;
  let num = 0;
  let den = 0;

  if (s.kind === 'perWeek') {
    const goal = Math.max(1, Math.min(7, s.times));
    const thisWeek = startOfWeek(today, weekStart);
    for (let w = startOfWeek(start, weekStart); w <= thisWeek; w = addDays(w, 7)) {
      const winFrom = maxKey(w, start);
      const winTo = minKey(addDays(w, 6), today);
      let done = 0;
      for (const k of rangeKeys(winFrom, winTo)) if (isDoneOn(habit, entries, k)) done++;
      let expected: number;
      if (w === thisWeek) {
        expected = Math.min(goal, done); // week still running: only credit, never penalise
      } else {
        const days = diffDays(winFrom, winTo) + 1;
        expected = Math.min(goal, Math.ceil((goal * days) / 7)); // pro-rate clipped weeks
      }
      num += Math.min(done, expected);
      den += expected;
    }
  } else {
    for (const k of rangeKeys(start, today)) {
      if (!isScheduledDay(s, k)) continue;
      const done = isDoneOn(habit, entries, k);
      if (k === today && !done) continue;
      den++;
      if (done) num++;
    }
  }
  return den === 0 ? null : num / den;
}

export interface WeekBar {
  start: DateKey;
  done: number;
  goal: number;
}

/** Completed days per week for the last `weeks` weeks (oldest first). */
export function weeklyCounts(
  habit: Habit,
  entries: Entries | undefined,
  today: DateKey,
  weekStart: WeekStart,
  weeks = 12,
): WeekBar[] {
  const s = habit.schedule;
  const goal = s.kind === 'daily' ? 7 : s.kind === 'weekdays' ? s.days.length : Math.min(7, s.times);
  const thisWeek = startOfWeek(today, weekStart);
  const out: WeekBar[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const w = addDays(thisWeek, -7 * i);
    out.push({ start: w, done: doneInWeekThrough(habit, entries, minKey(addDays(w, 6), today), weekStart), goal });
  }
  return out;
}

/** Today's due habits: how many are done, and overall fraction (partial counts give partial credit). */
export function todayProgress(
  habits: Habit[],
  log: Log,
  today: DateKey,
  weekStart: WeekStart,
): { done: number; total: number; fraction: number } {
  let total = 0;
  let sum = 0;
  let done = 0;
  for (const h of habits) {
    if (h.archived) continue;
    const e = log[h.id];
    if (!isDueOn(h, e, today, weekStart)) continue;
    total++;
    const t = Math.max(1, h.target);
    sum += Math.min(1, countOn(e, today) / t);
    if (isDoneOn(h, e, today)) done++;
  }
  return { done, total, fraction: total === 0 ? 0 : sum / total };
}

/** Aggregate completion across active habits over the last `days` days (default: the last 7). */
export function overallRate(
  habits: Habit[],
  log: Log,
  today: DateKey,
  _weekStart: WeekStart,
  days = 7,
): number | null {
  const from = addDays(today, -(days - 1));
  let num = 0;
  let den = 0;
  for (const h of habits) {
    if (h.archived) continue;
    const e = log[h.id];
    const start = maxKey(from, firstActiveKey(h, e));
    if (start > today) continue;
    const s = h.schedule;
    if (s.kind === 'perWeek') {
      const span = diffDays(start, today) + 1;
      let done = 0;
      for (const k of rangeKeys(start, today)) if (isDoneOn(h, e, k)) done++;
      const expected = Math.max(1, Math.min(s.times, Math.round((s.times * span) / 7)));
      // A young habit with nothing logged yet should not count against you.
      if (done === 0 && span < 7) continue;
      num += Math.min(done, expected);
      den += expected;
    } else {
      for (const k of rangeKeys(start, today)) {
        if (!isScheduledDay(s, k)) continue;
        const ok = isDoneOn(h, e, k);
        if (k === today && !ok) continue;
        den++;
        if (ok) num++;
      }
    }
  }
  return den === 0 ? null : num / den;
}

/** The habit with the best 30-day completion rate (ties broken by current streak). */
export function bestHabit(
  habits: Habit[],
  log: Log,
  today: DateKey,
  weekStart: WeekStart,
): { habit: Habit; rate: number; streak: StreakResult } | null {
  let best: { habit: Habit; rate: number; streak: StreakResult } | null = null;
  const from = addDays(today, -29);
  for (const h of habits) {
    if (h.archived) continue;
    const rate = completionRate(h, log[h.id], from, today, weekStart);
    if (rate === null) continue;
    const streak = computeStreak(h, log[h.id], today, weekStart);
    if (!best || rate > best.rate || (rate === best.rate && streak.current > best.streak.current)) {
      best = { habit: h, rate, streak };
    }
  }
  return best;
}
