import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { EMPTY_DATA, newId, parseAppData, type HabitDraft } from './lib/data';
import { todayKey } from './lib/dates';
import { loadData, loadSettings, saveData, saveSettings, type Settings } from './lib/storage';
import type { AppData, DateKey, Habit, WeekStart } from './lib/types';
import { DICTS, detectLang, localeFor, weekStartFor, type Dict, type Lang } from './i18n';

export interface Toast {
  id: number;
  message: string;
  undo?: () => void;
}

interface Store {
  ready: boolean;
  data: AppData;
  settings: Settings;
  today: DateKey;
  lang: Lang;
  locale: string;
  weekStart: WeekStart;
  t: Dict;
  toast: Toast | null;
  showToast: (message: string, undo?: () => void) => void;
  dismissToast: () => void;
  setCount: (habitId: string, key: DateKey, n: number) => void;
  addHabits: (drafts: HabitDraft[]) => void;
  updateHabit: (id: string, draft: HabitDraft) => void;
  moveHabit: (id: string, toIndex: number) => void;
  setArchived: (id: string, archived: boolean) => void;
  deleteHabit: (id: string) => void;
  replaceData: (data: AppData) => void;
  updateSettings: (patch: Partial<Settings>) => void;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

function useToday(): DateKey {
  const [today, setToday] = useState(() => todayKey());
  useEffect(() => {
    const tick = () => setToday(todayKey());
    const id = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, []);
  return today;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData>(EMPTY_DATA);
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [toast, setToast] = useState<Toast | null>(null);
  const today = useToday();
  const loaded = useRef(false);

  useEffect(() => {
    let alive = true;
    loadData().then((raw) => {
      if (!alive) return;
      if (raw) {
        try {
          setData(parseAppData(raw, todayKey()));
        } catch {
          /* corrupted: start fresh */
        }
      }
      loaded.current = true;
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (loaded.current) void saveData(data);
  }, [data]);

  useEffect(() => saveSettings(settings), [settings]);

  const lang: Lang = settings.lang ?? detectLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const showToast = useCallback((message: string, undo?: () => void) => {
    setToast({ id: Date.now(), message, undo });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  const setCount = useCallback((habitId: string, key: DateKey, n: number) => {
    setData((d) => {
      const entries = { ...(d.log[habitId] ?? {}) };
      if (n > 0) entries[key] = Math.min(999, n);
      else delete entries[key];
      return { ...d, log: { ...d.log, [habitId]: entries } };
    });
  }, []);

  const addHabits = useCallback(
    (drafts: HabitDraft[]) => {
      setData((d) => {
        const created: Habit[] = drafts.map((dr) => ({ ...dr, id: newId(), archived: false, createdAt: today }));
        return { ...d, habits: [...d.habits, ...created] };
      });
    },
    [today],
  );

  const updateHabit = useCallback((id: string, draft: HabitDraft) => {
    setData((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? { ...h, ...draft } : h)) }));
  }, []);

  const moveHabit = useCallback((id: string, toIndex: number) => {
    setData((d) => {
      const from = d.habits.findIndex((h) => h.id === id);
      if (from < 0) return d;
      const habits = [...d.habits];
      const [item] = habits.splice(from, 1);
      if (!item) return d;
      habits.splice(Math.max(0, Math.min(habits.length, toIndex)), 0, item);
      return { ...d, habits };
    });
  }, []);

  const setArchived = useCallback((id: string, archived: boolean) => {
    setData((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? { ...h, archived } : h)) }));
  }, []);

  const deleteHabit = useCallback((id: string) => {
    setData((d) => {
      const log = { ...d.log };
      delete log[id];
      return { ...d, habits: d.habits.filter((h) => h.id !== id), log };
    });
  }, []);

  const replaceData = useCallback((next: AppData) => setData(next), []);
  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);

  const value = useMemo<Store>(
    () => ({
      ready, data, settings, today, lang,
      locale: localeFor(lang),
      weekStart: weekStartFor(lang),
      t: DICTS[lang],
      toast, showToast, dismissToast,
      setCount, addHabits, updateHabit, moveHabit, setArchived, deleteHabit, replaceData, updateSettings,
    }),
    [ready, data, settings, today, lang, toast, showToast, dismissToast, setCount, addHabits, updateHabit,
      moveHabit, setArchived, deleteHabit, replaceData, updateSettings],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
