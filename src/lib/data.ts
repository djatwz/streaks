import { isValidKey } from './dates';
import {
  COLOR_KEYS,
  ICON_KEYS,
  type AppData,
  type ColorKey,
  type Habit,
  type IconKey,
  type Log,
  type Schedule,
  type Weekday,
} from './types';

export const EMPTY_DATA: AppData = { version: 1, habits: [], log: {} };

export function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch {
    /* fall through */
  }
  return `h_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function sanitizeSchedule(v: unknown): Schedule {
  if (isObj(v)) {
    if (v.kind === 'weekdays' && Array.isArray(v.days)) {
      const days = [...new Set(v.days.filter((d): d is Weekday => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
      if (days.length > 0) return { kind: 'weekdays', days };
    }
    if (v.kind === 'perWeek' && typeof v.times === 'number') {
      return { kind: 'perWeek', times: Math.min(7, Math.max(1, Math.round(v.times))) };
    }
  }
  return { kind: 'daily' };
}

function sanitizeHabit(v: unknown, fallbackDate: string): Habit | null {
  if (!isObj(v)) return null;
  if (typeof v.id !== 'string' || !v.id) return null;
  const name = typeof v.name === 'string' ? v.name.trim().slice(0, 60) : '';
  if (!name) return null;
  const reminder = typeof v.reminder === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.reminder) ? v.reminder : null;
  return {
    id: v.id,
    name,
    color: (COLOR_KEYS as readonly string[]).includes(v.color as string) ? (v.color as ColorKey) : 'coral',
    icon: (ICON_KEYS as readonly string[]).includes(v.icon as string) ? (v.icon as IconKey) : 'heart',
    schedule: sanitizeSchedule(v.schedule),
    target: typeof v.target === 'number' ? Math.min(99, Math.max(1, Math.round(v.target))) : 1,
    reminder,
    archived: v.archived === true,
    createdAt: typeof v.createdAt === 'string' && isValidKey(v.createdAt) ? v.createdAt : fallbackDate,
  };
}

/** Validate untrusted data (from storage or an imported backup). Throws on unusable input. */
export function parseAppData(raw: unknown, today: string): AppData {
  if (!isObj(raw) || !Array.isArray(raw.habits)) throw new Error('Not a Streaks backup');
  const habits: Habit[] = [];
  const seen = new Set<string>();
  for (const h of raw.habits) {
    const clean = sanitizeHabit(h, today);
    if (clean && !seen.has(clean.id)) {
      seen.add(clean.id);
      habits.push(clean);
    }
  }
  const log: Log = {};
  if (isObj(raw.log)) {
    for (const id of seen) {
      const entries = raw.log[id];
      if (!isObj(entries)) continue;
      const out: Record<string, number> = {};
      for (const [k, n] of Object.entries(entries)) {
        if (isValidKey(k) && typeof n === 'number' && Number.isFinite(n) && n > 0) out[k] = Math.min(999, Math.round(n));
      }
      log[id] = out;
    }
  }
  return { version: 1, habits, log };
}

export interface HabitDraft {
  name: string;
  color: ColorKey;
  icon: IconKey;
  schedule: Schedule;
  target: number;
  reminder: string | null;
}

export type SuggestionKey = 'water' | 'read' | 'move' | 'meditate' | 'sleep' | 'veggies';

export const SUGGESTIONS: { key: SuggestionKey; draft: Omit<HabitDraft, 'name'> }[] = [
  { key: 'water', draft: { color: 'sky', icon: 'water', schedule: { kind: 'daily' }, target: 8, reminder: null } },
  { key: 'read', draft: { color: 'amber', icon: 'book', schedule: { kind: 'daily' }, target: 1, reminder: null } },
  { key: 'move', draft: { color: 'coral', icon: 'run', schedule: { kind: 'perWeek', times: 3 }, target: 1, reminder: null } },
  { key: 'meditate', draft: { color: 'mint', icon: 'meditate', schedule: { kind: 'daily' }, target: 1, reminder: null } },
  { key: 'sleep', draft: { color: 'cobalt', icon: 'sleep', schedule: { kind: 'weekdays', days: [0, 1, 2, 3, 4] }, target: 1, reminder: null } },
  { key: 'veggies', draft: { color: 'lime', icon: 'vegetables', schedule: { kind: 'daily' }, target: 3, reminder: null } },
];
