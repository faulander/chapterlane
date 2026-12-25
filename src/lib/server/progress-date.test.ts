import { expect, it } from 'vitest';
import { progressTimestamp } from './progress-date';

const now = new Date('2026-03-29T08:30:00Z');

it('preserves today and assigns an evening entry to the selected date', () => {
	expect(progressTimestamp('2026-03-29', 'Europe/Vienna', now)).toBe(now.toISOString());
	expect(progressTimestamp('2026-03-28', 'Europe/Vienna', now)).toBe('2026-03-28T23:59:59Z');
});

it('respects local dates across UTC midnight', () => {
	const midnight = new Date('2026-03-29T22:30:00Z');
	expect(progressTimestamp('2026-03-30', 'Europe/Vienna', midnight)?.slice(0, 10)).toBe(
		'2026-03-30'
	);
	expect(progressTimestamp('2026-03-30', 'America/New_York', midnight)).toBeNull();
});

it('rejects invalid dates, future dates and unknown time zones', () => {
	for (const date of ['2026-02-29', '2026-03-30', '2026-03-29T08:00', 'invalid']) {
		expect(progressTimestamp(date, 'Europe/Vienna', now)).toBeNull();
	}
	expect(progressTimestamp('2026-03-29', 'invalid', now)).toBeNull();
});
