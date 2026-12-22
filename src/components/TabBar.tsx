import type { Route } from '../router';
import { useStore } from '../store';
import { IconList, IconSettings, IconStats, IconToday } from './Icons';

const TABS = [
  { name: 'today', Icon: IconToday },
  { name: 'stats', Icon: IconStats },
  { name: 'habits', Icon: IconList },
  { name: 'settings', Icon: IconSettings },
] as const;

function activeTab(route: Route): string {
  if (route.name === 'habit' || route.name === 'new') return 'today';
  if (route.name === 'edit') return 'habits';
  return route.name;
}

/** Bottom tab bar on phones; a floating pill nav at the top on wider screens. */
export function TabBar({ route }: { route: Route }) {
  const { t } = useStore();
  const current = activeTab(route);
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-card/85 pb-safe backdrop-blur-xl md:inset-x-auto md:bottom-auto md:left-1/2 md:top-4 md:-translate-x-1/2 md:rounded-full md:border md:pb-0 md:shadow-soft"
    >
      <ul className="mx-auto flex max-w-md md:gap-1 md:px-1.5 md:py-1.5">
        {TABS.map(({ name, Icon }) => {
          const active = current === name;
          return (
            <li key={name} className="flex-1">
              <a
                href={`#/${name}`}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition md:min-h-[40px] md:flex-row md:gap-2 md:rounded-full md:px-4 md:text-sm ${
                  active ? 'text-ink md:bg-ink md:text-paper' : 'text-muted hover:text-ink'
                }`}
              >
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full transition md:h-auto md:w-auto ${
                    active ? 'bg-sunk md:bg-transparent' : ''
                  }`}
                >
                  <Icon size={22} strokeWidth={active ? 2.2 : 1.8} />
                </span>
                <span className="font-display">{t.nav[name]}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
