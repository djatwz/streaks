import type { ReactNode, SVGProps } from 'react';
import type { IconKey } from '../lib/types';

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: P & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

const HABIT_PATHS: Record<IconKey, ReactNode> = {
  water: <><path d="M12 3.5c3.2 4 5.5 7 5.5 10a5.5 5.5 0 0 1-11 0c0-3 2.3-6 5.5-10Z" /><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4" /></>,
  book: <><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5Z" /><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5Z" /></>,
  run: <><circle cx="14.5" cy="4.5" r="1.8" /><path d="m7 21 3.2-5.2 3 2.2V22" /><path d="M6 11.5 9 8.5h4.5l2.5 4 3 1" /><path d="m13.5 8.5-3.3 7.3" /></>,
  meditate: <><circle cx="12" cy="5" r="2" /><path d="M12 8.5v5" /><path d="M7 11.5c1.5 1.3 3 2 5 2s3.5-.7 5-2" /><path d="M4 19c2.5-2.6 5-3.5 8-3.5s5.5.9 8 3.5" /><path d="M8 19.5h8" /></>,
  sleep: <><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /><path d="M15 4h3.5L15 8h3.5" /></>,
  code: <><path d="m8 7-5 5 5 5" /><path d="m16 7 5 5-5 5" /><path d="m13.5 4-3 16" /></>,
  guitar: <><path d="m14 10 6-6" /><path d="m18.5 2.5 3 3" /><path d="M11.6 8.6a3.2 3.2 0 0 0-4.4.4c-.6.7-.7 1.6-1.6 2.1-.8.4-2 .2-2.9 1.1-1.8 1.8-.6 5.1 1.3 7 1.9 1.9 5.2 3.1 7 1.3.9-.9.7-2.1 1.1-2.9.5-.9 1.4-1 2.1-1.6a3.2 3.2 0 0 0 .4-4.4" /><circle cx="10" cy="14" r="1.6" /></>,
  vegetables: <><path d="M5 19c-1-4 1-9 5-12l7 7c-3 4-8 6-12 5Z" /><path d="M17 14 10 7" /><path d="M15 5c1-1.8 2.7-2.6 4.5-2.5-.1 1.8-.9 3.5-2.7 4.5" /><path d="M17 7c1.8-.6 3.3-.2 4.5 1-1.2 1.2-2.8 1.6-4.5 1" /><path d="m8.5 13 2 2M6.5 16.5l1.5 1.5" /></>,
  dumbbell: <><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" /></>,
  pill: <><rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)" /><path d="m9.5 9.5 5 5" /></>,
  walk: <><circle cx="13" cy="4.5" r="1.8" /><path d="m9 21 2.5-6.5L14 17v4" /><path d="M8 11.5 10.5 8h3l2 3.5L18 13" /><path d="m11.5 14.5 2-6.5" /></>,
  pen: <><path d="M15.5 4.5 19.5 8.5 9 19H5v-4Z" /><path d="m13 7 4 4" /><path d="M13 19h7" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  'phone-off': <><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M11 18.5h2" /><path d="m3 3 18 18" /></>,
  language: <><path d="M3.5 6h9M8 4v2c0 4-2 7.5-4.5 9" /><path d="M5.5 10c1.2 2.3 3.2 4 5.5 5" /><path d="m12.5 20 4-9.5 4 9.5M14 17h5" /></>,
  heart: <><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z" /></>,
};

export function HabitIcon({ icon, ...p }: P & { icon: IconKey }) {
  return <Svg {...p}>{HABIT_PATHS[icon]}</Svg>;
}

export const IconToday = (p: P) => <Svg {...p}><rect x="3.5" y="4.5" width="17" height="16" rx="3.5" /><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4" /><path d="m9 15 2 2 4-4" /></Svg>;
export const IconStats = (p: P) => <Svg {...p}><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></Svg>;
export const IconList = (p: P) => <Svg {...p}><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></Svg>;
export const IconSettings = (p: P) => <Svg {...p}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="17" r="2.2" /></Svg>;
export const IconPlus = (p: P) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const IconMinus = (p: P) => <Svg {...p}><path d="M5 12h14" /></Svg>;
export const IconCheck = (p: P) => <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
export const IconBack = (p: P) => <Svg {...p}><path d="M15 5l-7 7 7 7" /></Svg>;
export const IconUp = (p: P) => <Svg {...p}><path d="m6 15 6-6 6 6" /></Svg>;
export const IconDown = (p: P) => <Svg {...p}><path d="m6 9 6 6 6-6" /></Svg>;
export const IconGrip = (p: P) => <Svg {...p}><circle cx="9" cy="6" r=".9" /><circle cx="15" cy="6" r=".9" /><circle cx="9" cy="12" r=".9" /><circle cx="15" cy="12" r=".9" /><circle cx="9" cy="18" r=".9" /><circle cx="15" cy="18" r=".9" /></Svg>;
export const IconFlame = (p: P) => <Svg {...p}><path d="M12 21c-3.9 0-7-2.8-7-6.6 0-3 1.8-4.9 3.3-6.4.4 1.6 1.3 2.6 2.4 3.1C10.5 7.6 12 4.6 14.5 3c-.3 2.7.6 4.3 2 5.9 1.4 1.5 2.5 3.1 2.5 5.5 0 3.8-3.1 6.6-7 6.6Z" /></Svg>;
export const IconTrophy = (p: P) => <Svg {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0Z" /><path d="M16 5.5h3a3 3 0 0 1-3 3.5M8 5.5H5a3 3 0 0 0 3 3.5M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z" /></Svg>;
export const IconEdit = (p: P) => <Svg {...p}><path d="M15.5 4.5 19.5 8.5 9 19H5v-4Z" /></Svg>;
export const IconArchive = (p: P) => <Svg {...p}><rect x="3.5" y="4" width="17" height="4.5" rx="1.2" /><path d="M5 8.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5M10 12.5h4" /></Svg>;
export const IconTrash = (p: P) => <Svg {...p}><path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7" /></Svg>;
export const IconBell = (p: P) => <Svg {...p}><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></Svg>;
export const IconMoon = (p: P) => <Svg {...p}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></Svg>;
export const IconDownload = (p: P) => <Svg {...p}><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></Svg>;
export const IconUpload = (p: P) => <Svg {...p}><path d="M12 20V9M7 13.5l5-5 5 5M5 4h14" /></Svg>;
