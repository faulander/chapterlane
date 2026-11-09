import { describe, it, expect } from 'vitest';
import { buildYearCalendar } from './year-calendar';

describe('buildYearCalendar', () => {
	const calendar = buildYearCalendar(
		2026,
		{
			pages: { '2026-02-27': 5, '2026-02-28': 25, '2026-03-01': 80 },
			finishedBooks: { '2026-02-28': ['Dune'] }
		},
		'2026-03-01'
	);

	it('has twelve months with correct lengths, including February in a non-leap year', () => {
		expect(calendar).toHaveLength(12);
		expect(calendar[1].days).toHaveLength(28);
		expect(calendar[11].days).toHaveLength(31);
	});

	it('offsets the first day for a Monday-first week', () => {
		// 1 Feb 2026 is a Sunday, 1 Mar 2026 too, 1 Jan 2026 is a Thursday.
		expect(calendar[0].offset).toBe(3);
		expect(calendar[1].offset).toBe(6);
	});

	it('buckets reading intensity and marks finish, today and future days', () => {
		const feb = calendar[1].days;
		expect(feb[26].level).toBe(1);
		expect(feb[27]).toMatchObject({ level: 2, finishedTitles: ['Dune'], future: false });
		expect(calendar[2].days[0]).toMatchObject({ level: 3, today: true, future: false });
		expect(calendar[2].days[1]).toMatchObject({ level: 0, future: true });
	});
});
