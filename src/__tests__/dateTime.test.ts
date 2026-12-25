import { describe, expect, it } from 'vitest';
import { matchesHistoryFilters } from '../utils/dateTime';

describe('matchesHistoryFilters', () => {
  // Friday, 25 Dec 2026 at 20:48 (8:48 PM) local time
  const ts = new Date(2026, 11, 25, 20, 48, 0).getTime();

  it('filters by year, month, date, day of week, time range, and query', () => {
    expect(
      matchesHistoryFilters(ts, '#1 Table 1 Biryani', {
        year: '2026',
        month: '11',
        date: '2026-12-25',
        dayOfWeek: '5', // Friday
        timeFrom: '20:00',
        timeTo: '21:00',
        query: 'biryani',
      }),
    ).toBe(true);

    expect(matchesHistoryFilters(ts, '#1 Table 1', { timeFrom: '21:00' })).toBe(false);
    expect(matchesHistoryFilters(ts, '#1 Table 1', { dayOfWeek: '1' })).toBe(false);
  });
});
