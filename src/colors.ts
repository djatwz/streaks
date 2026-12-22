import type { CSSProperties } from 'react';
import type { ColorKey } from './lib/types';

/** Saturated habit colors — the only bright things in the UI. */
export const HABIT_COLORS: Record<ColorKey, { base: string; ink: string }> = {
  coral: { base: '#FF6A55', ink: '#FFFFFF' },
  amber: { base: '#F7A928', ink: '#2A1A00' },
  lime: { base: '#7FCB3B', ink: '#132400' },
  mint: { base: '#1EC6A0', ink: '#002A20' },
  sky: { base: '#2FA8F5', ink: '#FFFFFF' },
  cobalt: { base: '#3C63F0', ink: '#FFFFFF' },
  pink: { base: '#F25AA8', ink: '#FFFFFF' },
  slate: { base: '#5E7088', ink: '#FFFFFF' },
};

/** CSS custom properties for a habit color: --c (fill), --c-ink (text on fill). */
export function colorVars(color: ColorKey): CSSProperties {
  const c = HABIT_COLORS[color];
  return { '--c': c.base, '--c-ink': c.ink } as CSSProperties;
}
