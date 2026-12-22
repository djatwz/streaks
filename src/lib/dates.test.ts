import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffDays,
  isValidKey,
  orderedWeekdays,
  rangeKeys,
  startOfWeek,
  toKey,
  weekdayOf,
} from './dates';

describe('date keys', () => {
  it('formats local dates with zero padding', () => {
    expect(toKey(new Date(2024, 0, 5, 23, 59))).toBe('2024-01-05');
    expect(toKey(new Date(2024, 11, 31, 0, 0))).toBe('2024-12-31');
  });

  it('validates keys, including leap days', () => {
    expect(isValidKey('2024-02-29')).toBe(true);
    expect(isValidKey('2023-02-29')).toBe(false);
    expect(isValidKey('2024-13-01')).toBe(false);
    expect(isValidKey('2024-1-01')).toBe(false);
    expect(isValidKey('nope')).toBe(false);
  });

  it('adds days across month, year and leap boundaries', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01');
    expect(addDays('2024-12-31', 1)).toBe('2025-01-01');
    expect(addDays('2025-01-01', -1)).toBe('2024-12-31');
    expect(addDays('2024-01-15', 0)).toBe('2024-01-15');
  });

  it('is unaffected by DST transitions (US and EU spring/fall)', () => {
    // US: 2024-03-10 spring forward, 2024-11-03 fall back. EU: 2024-03-31, 2024-10-27.
    expect(addDays('2024-03-09', 1)).toBe('2024-03-10');
    expect(addDays('2024-03-10', 1)).toBe('2024-03-11');
    expect(addDays('2024-11-02', 2)).toBe('2024-11-04');
    expect(addDays('2024-03-30', 2)).toBe('2024-04-01');
    expect(addDays('2024-10-26', 2)).toBe('2024-10-28');
    expect(diffDays('2024-03-01', '2024-04-01')).toBe(31);
    expect(diffDays('2024-10-01', '2024-11-30')).toBe(60);
  });

  it('knows the weekday of a key', () => {
    expect(weekdayOf('2024-06-03')).toBe(1); // Monday
    expect(weekdayOf('2024-06-09')).toBe(0); // Sunday
  });

  it('finds the start of the week for Sunday- and Monday-start locales', () => {
    // Wednesday 2024-06-05
    expect(startOfWeek('2024-06-05', 0)).toBe('2024-06-02');
    expect(startOfWeek('2024-06-05', 1)).toBe('2024-06-03');
    // Sunday 2024-06-09
    expect(startOfWeek('2024-06-09', 0)).toBe('2024-06-09');
    expect(startOfWeek('2024-06-09', 1)).toBe('2024-06-03');
  });

  it('builds inclusive ranges', () => {
    expect(rangeKeys('2024-02-27', '2024-03-01')).toEqual(['2024-02-27', '2024-02-28', '2024-02-29', '2024-03-01']);
    expect(rangeKeys('2024-03-02', '2024-03-01')).toEqual([]);
  });

  it('orders weekdays by week start', () => {
    expect(orderedWeekdays(0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(orderedWeekdays(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });
});
