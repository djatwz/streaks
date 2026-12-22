import { useEffect } from 'react';
import { isDoneOn } from './lib/habits';
import { useStore } from './store';

const FIRED_KEY = 'streaks:fired';

export type PermissionState = 'unsupported' | NotificationPermission;

export function notificationPermission(): PermissionState {
  try {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  try {
    if (!('Notification' in window)) return 'unsupported';
    return await Notification.requestPermission();
  } catch {
    return notificationPermission();
  }
}

export async function showLocalNotification(title: string, body: string, tag: string): Promise<void> {
  const icon = `${import.meta.env.BASE_URL}pwa-192.png`;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.getRegistration(),
        new Promise<undefined>((r) => setTimeout(() => r(undefined), 1500)),
      ]);
      if (reg) {
        await reg.showNotification(title, { body, tag, icon, badge: icon });
        return;
      }
    }
    new Notification(title, { body, tag, icon });
  } catch {
    /* notifications unavailable */
  }
}

function loadFired(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(FIRED_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function saveFired(v: Record<string, string>): void {
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

/**
 * While the app is open, checks every 20s whether any habit's reminder time has
 * arrived and it isn't done yet. Honest local reminders: there is no push server.
 */
export function useReminders(): void {
  const { data, settings, today, t } = useStore();

  useEffect(() => {
    if (!settings.reminders || notificationPermission() !== 'granted') return;
    const check = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const fired = loadFired();
      let changed = false;
      for (const h of data.habits) {
        if (h.archived || !h.reminder || fired[h.id] === today) continue;
        if (h.reminder > hhmm) continue;
        // Only fire within 10 minutes of the reminder time (don't spam on late opens).
        const [rh, rm] = h.reminder.split(':').map(Number);
        const late = now.getHours() * 60 + now.getMinutes() - ((rh ?? 0) * 60 + (rm ?? 0));
        fired[h.id] = today;
        changed = true;
        if (late > 10 || isDoneOn(h, data.log[h.id], today)) continue;
        void showLocalNotification(h.name, t.settings.reminderBody, `streaks-${h.id}`);
      }
      if (changed) saveFired(fired);
    };
    check();
    const id = window.setInterval(check, 20_000);
    return () => window.clearInterval(id);
  }, [data, settings.reminders, today, t]);
}
