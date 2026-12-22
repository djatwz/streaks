import { get, set } from 'idb-keyval';
import type { AppData } from './types';
import type { Lang } from '../i18n';

const DATA_KEY = 'streaks:data';
const SETTINGS_KEY = 'streaks:settings';

export type ThemePref = 'system' | 'light' | 'dark';

export interface Settings {
  lang: Lang | null; // null = follow navigator.language
  theme: ThemePref;
  reminders: boolean;
  onboarded: boolean;
}

export const DEFAULT_SETTINGS: Settings = { lang: null, theme: 'system', reminders: false, onboarded: false };

/** Load raw data: IndexedDB first, then the localStorage mirror. Never throws. */
export async function loadData(): Promise<unknown> {
  try {
    // Guard against IndexedDB hanging (seen in some private/embedded browsers).
    const v = await Promise.race([
      get<unknown>(DATA_KEY),
      new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 1500)),
    ]);
    if (v) return v;
  } catch {
    /* IndexedDB unavailable (private mode, etc.) */
  }
  try {
    const s = localStorage.getItem(DATA_KEY);
    if (s) return JSON.parse(s);
  } catch {
    /* ignore */
  }
  return null;
}

/** Persist to IndexedDB and mirror to localStorage as a fallback. Never throws. */
export async function saveData(data: AppData): Promise<void> {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch {
    /* quota or disabled */
  }
  try {
    await set(DATA_KEY, data);
  } catch {
    /* ignore */
  }
}

export function loadSettings(): Settings {
  try {
    const s = localStorage.getItem(SETTINGS_KEY);
    if (s) {
      const v = JSON.parse(s) as Partial<Settings>;
      return {
        lang: v.lang === 'en' || v.lang === 'es' ? v.lang : null,
        theme: v.theme === 'light' || v.theme === 'dark' ? v.theme : 'system',
        reminders: v.reminders === true,
        onboarded: v.onboarded === true,
      };
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
