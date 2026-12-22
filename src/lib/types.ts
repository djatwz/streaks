export type DateKey = string; // 'YYYY-MM-DD' in the user's local calendar

/** 0 = Sunday … 6 = Saturday (same as Date#getDay) */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Schedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: Weekday[] }
  | { kind: 'perWeek'; times: number };

export const COLOR_KEYS = ['coral', 'amber', 'lime', 'mint', 'sky', 'cobalt', 'pink', 'slate'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export const ICON_KEYS = [
  'water', 'book', 'run', 'meditate', 'sleep', 'code', 'guitar', 'vegetables',
  'dumbbell', 'pill', 'walk', 'pen', 'sun', 'phone-off', 'language', 'heart',
] as const;
export type IconKey = (typeof ICON_KEYS)[number];

export interface Habit {
  id: string;
  name: string;
  color: ColorKey;
  icon: IconKey;
  schedule: Schedule;
  /** How many times per day counts as "done" (1 = simple check-off). */
  target: number;
  /** Local reminder time 'HH:MM', or null. */
  reminder: string | null;
  archived: boolean;
  createdAt: DateKey;
}

/** habitId -> dateKey -> count */
export type Log = Record<string, Record<DateKey, number>>;

export interface AppData {
  version: 1;
  habits: Habit[]; // array order = display order
  log: Log;
}

/** 0 = weeks start Sunday, 1 = weeks start Monday */
export type WeekStart = 0 | 1;
