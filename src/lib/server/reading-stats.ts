export type LibraryBook = {
	id: string;
	title: string;
	cover: string | null;
	language: string;
	status: string | null;
	start: string | null;
	finish: string | null;
	pages: number | null;
	authors: string[];
};
export type Entry = { id: string; day: string; page: number | null; place: string | null };
const dayNumber = (day: string) => Date.parse(day) / 86400000;
function rank(names: string[]) {
	const counts = new Map<string, number>();
	for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
	return Array.from(counts, ([name, count]) => ({ name, count })).sort(
		(a, b) => b.count - a.count || a.name.localeCompare(b.name)
	);
}
function average(books: LibraryBook[]) {
	const lengths = books.flatMap((b) => (b.pages && b.pages > 0 ? [b.pages] : []));
	return lengths.length ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length) : null;
}
export function summarize(
	library: LibraryBook[],
	entries: Entry[],
	year: number | null,
	today: string
) {
	const current = Number(today.slice(0, 4));
	const inPeriod = (day: string | null) => year === null || day?.slice(0, 4) === String(year);
	const completed = library.filter((b) => b.status === 'completed');
	const selected = completed.filter((b) => inPeriod(b.finish));
	const prior = year ? completed.filter((b) => b.finish?.startsWith(String(year - 1))) : [];
	const books = selected.map((b) => ({
		id: b.id,
		title: b.title,
		cover: b.cover,
		finish: b.finish,
		pages: b.pages,
		days:
			b.start && b.finish && b.start <= b.finish
				? dayNumber(b.finish) - dayNumber(b.start) + 1
				: null
	}));
	const days = new Map<string, { pages: number; ids: Set<string> }>();
	const places = new Map<string, Set<string>>();
	const maximum = new Map<string, number>();
	const months = Array<number>(12).fill(0),
		previous = months.slice(),
		finishes = months.slice();
	const annual = new Map<string, { pages: number; books: number }>();
	function record(day: string, id: string, pages: number, finish = false) {
		const month = Number(day.slice(5, 7)) - 1;
		const key = day.slice(0, 4);
		if (year && key === String(year - 1)) previous[month] += pages;
		if (!inPeriod(day)) return;
		const daily = days.get(day) ?? { pages: 0, ids: new Set<string>() };
		daily.pages += pages;
		daily.ids.add(id);
		days.set(day, daily);
		const total = annual.get(key) ?? { pages: 0, books: 0 };
		total.pages += pages;
		months[month] += pages;
		if (finish) {
			finishes[month]++;
			total.books++;
		}
		annual.set(key, total);
	}
	// Carry progress across year boundaries. Corrections and duplicate syncs must not add pages twice.
	for (const e of entries) {
		const before = maximum.get(e.id) ?? 0;
		const after = Math.max(before, e.page ?? 0);
		maximum.set(e.id, after);
		record(e.day, e.id, after - before);
		if (e.place && inPeriod(e.day)) {
			const ids = places.get(e.place) ?? new Set<string>();
			ids.add(e.id);
			places.set(e.place, ids);
		}
	}
	for (const b of completed)
		if (b.finish)
			record(b.finish, b.id, Math.max(0, (b.pages ?? 0) - (maximum.get(b.id) ?? 0)), true);
	const weekdays = Array<number>(7).fill(0);
	let last = -Infinity,
		run = 0,
		longest = 0;
	const titles = new Map(library.map((b) => [b.id, b.title]));
	const activity = Array.from(days.keys())
		.sort()
		.map((day) => {
			const value = days.get(day)!;
			const n = dayNumber(day);
			weekdays[(new Date(day).getUTCDay() + 6) % 7]++;
			run = n === last + 1 ? run + 1 : 1;
			last = n;
			longest = Math.max(longest, run);
			return { day, pages: value.pages, titles: Array.from(value.ids, (id) => titles.get(id)!) };
		});
	// Keep calendar years separate even in the all-time view.
	const monthlyPages = new Map<string, number>();
	for (const { day, pages } of activity) {
		const month = day.slice(0, 7);
		if (pages > 0) monthlyPages.set(month, (monthlyPages.get(month) ?? 0) + pages);
	}
	const best = [...monthlyPages].sort((a, b) => b[1] - a[1])[0];
	const bestMonth = best
		? {
				month: best[0],
				pages: best[1],
				books: selected.filter((book) => book.finish?.startsWith(best[0])).length
			}
		: null;
	const oldAuthors = new Set(
		completed
			.filter((b) => year && b.finish && b.finish.slice(0, 4) < String(year))
			.flatMap((b) => b.authors)
	);
	const authors = rank(selected.flatMap((b) => b.authors));
	const lengths = books.flatMap((b) => (b.pages && b.pages > 0 ? [b.pages] : []));
	const buckets = [1, 200, 400, 600, 1000].map(
		(min, i, bounds) => lengths.filter((n) => n >= min && n < (bounds[i + 1] ?? Infinity)).length
	);
	return {
		year,
		current,
		today,
		books,
		activity,
		months,
		previous,
		finishes,
		weekdays,
		longest,
		streak: dayNumber(today) - last <= 1 ? run : 0,
		annual: Array.from(annual, ([year, value]) => ({ year, ...value })).sort((a, b) =>
			a.year.localeCompare(b.year)
		),
		pages: months.reduce((a, b) => a + b, 0),
		average: average(selected),
		priorAverage: average(prior),
		priorCount: prior.filter((b) => year !== current || b.finish!.slice(5) <= today.slice(5))
			.length,
		bestMonth,
		newAuthors: authors.filter((a) => !oldAuthors.has(a.name)).length,
		authors: authors.slice(0, 10),
		languages: rank(selected.map((b) => b.language)),
		buckets,
		places: Array.from(places, ([name, ids]) => ({ name, count: ids.size })).sort(
			(a, b) => b.count - a.count
		),
		library: {
			total: library.length,
			statuses: rank(library.map((b) => b.status ?? 'unknown')),
			authors: {
				read: rank(completed.flatMap((b) => b.authors)).slice(0, 10),
				wanted: rank(library.filter((b) => b.status === 'planned').flatMap((b) => b.authors)).slice(
					0,
					10
				),
				all: rank(library.flatMap((b) => b.authors)).slice(0, 10)
			}
		}
	};
}
