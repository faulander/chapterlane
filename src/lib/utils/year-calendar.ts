export interface YearActivity {
	/** Progress entries per UTC day (YYYY-MM-DD). */
	entries: Record<string, number>;
	/** UTC days on which a book was finished. */
	finished: string[];
}

export interface CalendarDay {
	date: string;
	/** 0 = no reading; 1–3 = light to heavy (1, 2–3, 4+ progress entries). */
	level: 0 | 1 | 2 | 3;
	finished: boolean;
	future: boolean;
	today: boolean;
}

export interface CalendarMonth {
	/** 0-based month index. */
	month: number;
	/** Empty cells before day 1, with weeks starting on Monday. */
	offset: number;
	days: CalendarDay[];
}

function level(entries: number): CalendarDay['level'] {
	if (entries <= 0) return 0;
	if (entries === 1) return 1;
	if (entries <= 3) return 2;
	return 3;
}

/** Twelve month grids for a year; all dates are UTC calendar days like the reading streak. */
export function buildYearCalendar(
	year: number,
	activity: YearActivity,
	today: string
): CalendarMonth[] {
	const finished = new Set(activity.finished);
	return Array.from({ length: 12 }, (_, month) => {
		const first = new Date(Date.UTC(year, month, 1));
		const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
		const days = Array.from({ length }, (_, index) => {
			const date = new Date(Date.UTC(year, month, index + 1)).toISOString().slice(0, 10);
			return {
				date,
				level: level(activity.entries[date] ?? 0),
				finished: finished.has(date),
				future: date > today,
				today: date === today
			};
		});
		return { month, offset: (first.getUTCDay() + 6) % 7, days };
	});
}
