import type { DateKey, WeekStart, Weekday } from './types';

/*
 * All calendar math is done on 'YYYY-MM-DD' keys converted to UTC-midnight
 * timestamps. UTC has no DST, so adding N days is always exactly N * 86_400_000 ms,
 * and the key never drifts across a daylight-saving change in the user's zone.
 * Only `todayKey`/`toKey` look at the local clock.
 */

const DAY_MS = 86_400_000;
const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date of a Date object as a key. */
export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(now: Date = new Date()): DateKey {
  return toKey(now);
}

export function isValidKey(key: string): boolean {
  const m = KEY_RE.exec(key);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

function keyToUtc(key: DateKey): number {
  const m = KEY_RE.exec(key);
  if (!m) throw new Error(`Invalid date key: ${key}`);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function utcToKey(ms: number): DateKey {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(key: DateKey, n: number): DateKey {
  return utcToKey(keyToUtc(key) + n * DAY_MS);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((keyToUtc(b) - keyToUtc(a)) / DAY_MS);
}

export function weekdayOf(key: DateKey): Weekday {
  return new Date(keyToUtc(key)).getUTCDay() as Weekday;
}

/** First day of the week containing `key`. */
export function startOfWeek(key: DateKey, weekStart: WeekStart): DateKey {
  const offset = (weekdayOf(key) - weekStart + 7) % 7;
  return addDays(key, -offset);
}

/** Inclusive list of keys from `from` to `to`. Empty if from > to. */
export function rangeKeys(from: DateKey, to: DateKey): DateKey[] {
  const n = diffDays(from, to);
  const out: DateKey[] = [];
  for (let i = 0; i <= n; i++) out.push(addDays(from, i));
  return out;
}

export function minKey(a: DateKey, b: DateKey): DateKey {
  return a < b ? a : b;
}

export function maxKey(a: DateKey, b: DateKey): DateKey {
  return a > b ? a : b;
}

/** A Date at local noon for a key — safe to hand to Intl formatters. */
export function keyToLocalDate(key: DateKey): Date {
  const m = KEY_RE.exec(key);
  if (!m) throw new Error(`Invalid date key: ${key}`);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
}

/** Weekdays in display order for a given week start. */
export function orderedWeekdays(weekStart: WeekStart): Weekday[] {
  return Array.from({ length: 7 }, (_, i) => ((i + weekStart) % 7) as Weekday);
}
