import { useEffect, useState } from 'react';

export type Route =
  | { name: 'today' }
  | { name: 'stats' }
  | { name: 'habits' }
  | { name: 'settings' }
  | { name: 'new' }
  | { name: 'edit'; id: string }
  | { name: 'habit'; id: string };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [a, b] = parts;
  switch (a) {
    case 'stats':
    case 'habits':
    case 'settings':
    case 'new':
      return { name: a };
    case 'edit':
      return b ? { name: 'edit', id: b } : { name: 'habits' };
    case 'habit':
      return b ? { name: 'habit', id: b } : { name: 'today' };
    default:
      return { name: 'today' };
  }
}

export function navigate(path: string): void {
  const target = `#/${path.replace(/^\//, '')}`;
  if (window.location.hash !== target) window.location.hash = target;
}

/** Go back if we navigated within the app, otherwise to a fallback. */
let inAppSteps = 0;

export function goBack(fallback = 'today'): void {
  if (inAppSteps > 0) {
    inAppSteps -= 2; // the back navigation itself fires another hashchange (+1)
    window.history.back();
  } else {
    navigate(fallback);
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => {
      inAppSteps = Math.max(0, inAppSteps + 1);
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
