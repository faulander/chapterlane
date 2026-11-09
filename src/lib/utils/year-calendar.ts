export interface YearActivity {
	/** Pages read per UTC day (YYYY-MM-DD), estimated from progress-entry deltas. */
	pages: Record<string, number>;
	/** Titles of books finished on each UTC day (YYYY-MM-DD). */
	finishedBooks: Record<string, string[]>;
}

export interface CalendarDay {
	date: string;
	/** 0 = no reading; 1–3 = light to heavy pages read that day. */
	level: 0 | 1 | 2 | 3;
	pages: number;
	finishedTitles: string[];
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

function level(pages: number): CalendarDay['level'] {
	if (pages <= 0) return 0;
	if (pages < 20) return 1;
	if (pages < 50) return 2;
	return 3;
}

/** Twelve month grids for a year; all dates are UTC calendar days like the reading streak. */
export function buildYearCalendar(
	year: number,
	activity: YearActivity,
	today: string
): CalendarMonth[] {
	return Array.from({ length: 12 }, (_, month) => {
		const first = new Date(Date.UTC(year, month, 1));
		const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
		const days = Array.from({ length }, (_, index) => {
			const date = new Date(Date.UTC(year, month, index + 1)).toISOString().slice(0, 10);
			const pages = activity.pages[date] ?? 0;
			return {
				date,
				level: level(pages),
				pages,
				finishedTitles: activity.finishedBooks[date] ?? [],
				future: date > today,
				today: date === today
			};
		});
		return { month, offset: (first.getUTCDay() + 6) % 7, days };
	});
}
