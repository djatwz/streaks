import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Confirm } from '../components/Confirm';
import { IconBell, IconDownload, IconUpload } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import { parseAppData } from '../lib/data';
import type { ThemePref } from '../lib/storage';
import type { AppData } from '../lib/types';
import type { Lang } from '../i18n';
import { notificationPermission, requestNotificationPermission, showLocalNotification, type PermissionState } from '../reminders';
import { useStore } from '../store';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-sunk p-1" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-[40px] rounded-full px-3 text-sm font-semibold transition ${value === o.value ? 'bg-card text-ink shadow-soft' : 'text-muted'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function SettingsView() {
  const { t, settings, updateSettings, lang, data, today, replaceData, showToast } = useStore();
  const [perm, setPerm] = useState<PermissionState>(() => notificationPermission());
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [installEvt, setInstallEvt] = useState<InstallPromptEvent | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);

  const enableReminders = async () => {
    const p = await requestNotificationPermission();
    setPerm(p);
    if (p === 'granted') updateSettings({ reminders: true });
  };

  const exportData = () => {
    try {
      const blob = new Blob([JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `streaks-backup-${today}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(t.settings.exportDone);
    } catch {
      /* ignore */
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = parseAppData(JSON.parse(await file.text()), today);
      setPendingImport(parsed);
    } catch {
      showToast(t.settings.importError);
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const remindersOn = settings.reminders && perm === 'granted';

  return (
    <div>
      <PageHeader title={t.settings.title} />
      <div className="space-y-3">
        <Section title={t.settings.appearance}>
          <p className="label">{t.settings.theme}</p>
          <Segmented<ThemePref> label={t.settings.theme} value={settings.theme} onChange={(theme) => updateSettings({ theme })}
            options={[{ value: 'system', label: t.settings.themeSystem }, { value: 'light', label: t.settings.themeLight }, { value: 'dark', label: t.settings.themeDark }]} />
          <p className="label mt-4">{t.settings.language}</p>
          <Segmented<Lang> label={t.settings.language} value={lang} onChange={(l) => updateSettings({ lang: l })}
            options={[{ value: 'en', label: 'English' }, { value: 'es', label: 'Español' }]} />
        </Section>

        <Section title={t.settings.reminders}>
          <p className="text-[14px] leading-relaxed text-muted">{t.settings.remindersBody}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {perm === 'unsupported' ? (
              <p className="text-sm font-semibold">{t.settings.remindersUnsupported}</p>
            ) : perm === 'denied' ? (
              <p className="text-sm font-semibold">{t.settings.remindersBlocked}</p>
            ) : remindersOn ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold"><IconBell size={18} /> {t.settings.remindersOn}</span>
                <span className="flex-1" />
                <button type="button" className="btn-ghost" onClick={() => void showLocalNotification(t.appName, t.settings.testBody, 'streaks-test')}>{t.settings.testReminder}</button>
                <button type="button" className="btn-ghost" onClick={() => updateSettings({ reminders: false })}>{t.settings.disableReminders}</button>
              </>
            ) : (
              <button type="button" className="btn-primary" onClick={() => void enableReminders()}><IconBell size={18} /> {t.settings.enableReminders}</button>
            )}
          </div>
        </Section>

        <Section title={t.settings.data}>
          <p className="text-[14px] leading-relaxed text-muted">{t.settings.dataBody}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={exportData}><IconDownload size={18} /> {t.settings.export}</button>
            <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}><IconUpload size={18} /> {t.settings.import}</button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void onFile(e.target.files?.[0])} />
          </div>
          {pendingImport && (
            <div className="mt-3">
              <Confirm
                message={t.settings.importConfirm(pendingImport.habits.length)}
                confirmLabel={t.settings.replace}
                cancelLabel={t.settings.cancel}
                danger
                onCancel={() => setPendingImport(null)}
                onConfirm={() => {
                  replaceData(pendingImport);
                  updateSettings({ onboarded: true });
                  setPendingImport(null);
                  showToast(t.settings.importDone);
                }}
              />
            </div>
          )}
        </Section>

        <Section title={t.settings.install}>
          <p className="text-[14px] leading-relaxed text-muted">{t.settings.installBody}</p>
          <p className="mt-2 text-[14px] font-semibold">{t.settings.offline}</p>
          {installEvt && (
            <button type="button" className="btn-primary mt-3" onClick={() => { void installEvt.prompt(); setInstallEvt(null); }}>
              {t.settings.installButton}
            </button>
          )}
        </Section>

        <Section title={t.settings.about}>
          <p className="text-[14px] leading-relaxed text-muted">{t.settings.aboutBody}</p>
          <a className="mt-2 inline-block text-sm font-semibold underline underline-offset-4" href="https://github.com/djatwz/streaks" target="_blank" rel="noreferrer">
            {t.settings.source}
          </a>
        </Section>
      </div>
    </div>
  );
}
