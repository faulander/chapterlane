import { describe, expect, it } from 'vitest';
import { feedAge } from './feed-groups';

describe('feedAge', () => {
	const now = new Date('2026-12-30T08:40:00Z');
	const personal = (at: string) => feedAge(at, now, { personal: true });

	it('gives backdated reading days an age in calendar days', () => {
		expect(personal('2026-12-30 23:59:59')).toEqual({ unit: 'day', value: 0 });
		expect(personal('2026-12-29 23:59:59')).toEqual({ unit: 'day', value: 1 });
		expect(personal('2026-12-28 23:59:59')).toEqual({ unit: 'day', value: 2 });
		expect(personal('2026-12-23 23:59:59').unit).toBe('date');
	});
	it('counts timed reading entries by calendar day once they are a day old', () => {
		expect(personal('2026-12-30 00:37:32')).toEqual({ unit: 'hour', value: 8 });
		expect(personal('2026-12-24 18:00:00')).toEqual({ unit: 'day', value: 6 });
	});
	it('keeps elapsed time for social events', () => {
		expect(feedAge('2026-12-29 23:59:59', now)).toEqual({ unit: 'hour', value: 8 });
		expect(feedAge('2026-12-28 18:00:00', now)).toEqual({ unit: 'day', value: 1 });
		expect(feedAge('2026-12-30 08:39:50', now)).toEqual({ unit: 'second', value: 0 });
	});
});
