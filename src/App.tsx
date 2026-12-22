import { useEffect } from 'react';
import { TabBar } from './components/TabBar';
import { ToastHost } from './components/Toast';
import { useReminders } from './reminders';
import { useRoute } from './router';
import { useStore } from './store';
import { HabitDetail } from './views/HabitDetail';
import { HabitForm } from './views/HabitForm';
import { HabitsView } from './views/HabitsView';
import { Onboarding } from './views/Onboarding';
import { SettingsView } from './views/SettingsView';
import { StatsView } from './views/StatsView';
import { TodayView } from './views/TodayView';

function useTheme() {
  const { settings } = useStore();
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = settings.theme === 'dark' || (settings.theme === 'system' && mq.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151618' : '#f2f1ec');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme]);
}

export default function App() {
  const route = useRoute();
  const { ready, data, settings, t } = useStore();
  useTheme();
  useReminders();

  const showOnboarding = ready && !settings.onboarded && data.habits.length === 0 && route.name === 'today';

  let view;
  if (!ready) view = <div className="h-[60vh]" aria-busy="true" />;
  else if (showOnboarding) view = <Onboarding />;
  else {
    switch (route.name) {
      case 'stats': view = <StatsView />; break;
      case 'habits': view = <HabitsView />; break;
      case 'settings': view = <SettingsView />; break;
      case 'new': view = <HabitForm key="new" />; break;
      case 'edit': view = <HabitForm key={route.id} editId={route.id} />; break;
      case 'habit': view = <HabitDetail id={route.id} />; break;
      default: view = <TodayView />;
    }
  }

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        {t.a11y.skip}
      </a>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-xl px-4 pt-safe outline-none md:pt-20"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 110px)' }}
      >
        <div className="pt-6">{view}</div>
      </main>
      {!showOnboarding && <TabBar route={route} />}
      <ToastHost />
    </>
  );
}
