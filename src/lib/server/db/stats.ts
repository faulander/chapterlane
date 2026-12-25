import { getDb } from './connection';
import { summarize, type LibraryBook, type Entry } from '../reading-stats';

export function getStats(userId: string, year: number | null, today: string) {
	const db = getDb();
	const books = db
		.prepare(
			`SELECT b.id, COALESCE(t.translated_title,b.original_title) title,
			 b.cover_url cover,b.original_language language,sd.system_category status,
			 date(ub.started_at) start,date(ub.finished_at) finish,ub.user_total_pages pages,
			 (SELECT json_group_array(a.name) FROM book_authors ba JOIN authors a ON a.id=ba.author_id WHERE ba.book_id=b.id) authors
			 FROM user_books ub JOIN books b ON b.id=ub.book_id
			 JOIN users u ON u.id=ub.user_id
			 LEFT JOIN book_title_translations t ON t.book_id=b.id AND t.language_code=u.preferred_language
			 LEFT JOIN status_definitions sd ON sd.id=ub.current_status_id
			 WHERE ub.user_id=? ORDER BY finish DESC,b.id`
		)
		.all(userId) as (Omit<LibraryBook, 'authors'> & { authors: string })[];
	const entries = db
		.prepare(
			`SELECT ub.book_id id,date(pe.created_at) day,
			 COALESCE(pe.page,CAST(pe.percent*ub.user_total_pages/100.0 AS INTEGER)) page, rp.name place
			 FROM progress_entries pe JOIN user_books ub ON ub.id=pe.user_book_id
			 LEFT JOIN reading_places rp ON rp.id=pe.reading_place_id AND rp.user_id=ub.user_id
			 WHERE ub.user_id=? AND date(pe.created_at) IS NOT NULL ORDER BY julianday(pe.created_at),pe.rowid`
		)
		.all(userId) as Entry[];
	return summarize(
		books.map((b) => ({ ...b, authors: JSON.parse(b.authors) })),
		entries,
		year,
		today
	);
}
