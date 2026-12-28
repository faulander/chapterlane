import { describe, expect, it } from 'vitest';
import { summarize, type LibraryBook, type Entry } from './reading-stats';

const book: LibraryBook = {
	id: 'a',
	title: 'Book',
	cover: null,
	status: 'completed',
	start: '2025-12-30',
	finish: '2026-01-03',
	pages: 300,
	language: 'en',
	authors: ['Ada']
};
const entries: Entry[] = [
	{ id: 'a', day: '2025-12-31', page: 150, place: 'Home' },
	{ id: 'a', day: '2026-01-01', page: 180, place: 'Train' },
	{ id: 'a', day: '2026-01-01', page: 120, place: 'Train' },
	{ id: 'a', day: '2026-01-02', page: 180, place: 'Train' }
];
describe('reading stats', () => {
	it('carries progress across years and adds only remaining pages on completion', () => {
		const result = summarize([book], entries, 2026, '2026-01-04');
		expect(result.previous[11]).toBe(150);
		expect(result.months[0]).toBe(150);
		expect(result.activity.map((a) => a.pages)).toEqual([30, 0, 120]);
		expect(result.places).toEqual([{ name: 'Train', count: 1 }]);
		expect(result.longest).toBe(3);
		expect(result.streak).toBe(3);
		expect(result.books[0].days).toBe(5);
	});
	it('keeps undated books in all-time totals without assigning a finish date', () => {
		const result = summarize(
			[book, { ...book, id: 'b', finish: null, pages: null }],
			entries,
			null,
			'2026-01-05'
		);
		expect(result.books).toHaveLength(2);
		expect(result.average).toBe(300);
		expect(result.annual).toEqual([
			{ year: '2025', pages: 150, books: 0 },
			{ year: '2026', pages: 150, books: 1 }
		]);
		expect(result.streak).toBe(0);
		expect(result.longest).toBe(4);
	});
	it('separates library scopes and compares only the elapsed part of last year', () => {
		const result = summarize(
			[
				book,
				{ ...book, id: 'b', finish: '2025-11-02' },
				{ ...book, id: 'c', status: 'planned', finish: null, authors: ['Ben'] }
			],
			[],
			2026,
			'2026-02-01'
		);
		expect(result.priorCount).toBe(0);
		expect(result.newAuthors).toBe(0);
		expect(result.authors).toEqual([{ name: 'Ada', count: 1 }]);
		expect(result.library.authors.wanted).toEqual([{ name: 'Ben', count: 1 }]);
		expect(result.library.total).toBe(3);
	});
	it('ranks calendar months by pages, including months without a finish', () => {
		const library = [book, { ...book, id: 'b', status: 'active', finish: null }];
		const logs = [
			{ id: 'b', day: '2025-01-02', page: 200, place: null },
			{ id: 'b', day: '2026-02-02', page: 410, place: null },
			{ id: 'b', day: '2026-02-10', page: 520, place: null }
		];
		for (const year of [2026, null]) {
			expect(summarize(library, logs, year, '2026-03-01').bestMonth).toEqual({
				month: '2026-02',
				pages: 320,
				books: 0
			});
		}
		expect(summarize(library, logs.slice(0, 2), 2026, '2026-03-01').bestMonth).toEqual({
			month: '2026-01',
			pages: 300,
			books: 1
		});
		expect(summarize([{ ...book, pages: null }], [], 2026, '2026-03-01').bestMonth).toBeNull();
	});
	it('handles empty years', () => {
		const result = summarize([], [], 2026, '2026-02-01');
		expect(result.activity).toEqual([]);
		expect(result.average).toBeNull();
		expect(result.bestMonth).toBeNull();
		expect(result.streak).toBe(0);
	});
});
