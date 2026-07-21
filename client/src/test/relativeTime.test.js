import { describe, it, expect } from 'vitest';
import { relativeTime } from '../utils/relativeTime.js';

describe('relativeTime', () => {
  const now = new Date('2020-10-22T12:00:00Z').getTime();

  it('returns empty string for missing/invalid input', () => {
    expect(relativeTime('', now)).toBe('');
    expect(relativeTime('not-a-date', now)).toBe('');
  });

  it('formats days with correct pluralization', () => {
    expect(relativeTime('2020-10-18T12:00:00Z', now)).toBe('4 days ago');
    expect(relativeTime('2020-10-21T12:00:00Z', now)).toBe('1 day ago');
  });

  it('falls back to hours and minutes', () => {
    expect(relativeTime('2020-10-22T09:00:00Z', now)).toBe('3 hours ago');
    expect(relativeTime('2020-10-22T11:59:00Z', now)).toBe('1 minute ago');
  });
});
