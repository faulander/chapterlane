import { createLogger } from '../utils/logger';
import { progressTimestamp } from '../progress-date';
import {
	progress_invalid_date,
	progress_page_too_high,
	progress_required
} from '$lib/paraglide/messages';
import { createProgressEntry, getLatestProgress } from '../db/progress';
import { getUserBookById, updateUserBook } from '../db/library';
import { getBookById } from '../db/books';
import { getStatusById } from '../db/statuses';
import { emitProgressLogged, emitProgressMilestone } from './feed-service';

const log = createLogger('progress');

export interface LogProgressInput {
	userBookId: string;
	page?: number | null;
	percent?: number | null;
	readingPlaceId?: string | null;
	note?: string | null;
	readAt?: string;
}

export function logManualProgress(userId: string, userBookId: string, data: FormData) {
	const day = String(data.get('read_date') ?? '');
	const readAt = day ? progressTimestamp(day, String(data.get('time_zone') ?? '')) : undefined;
	if (readAt === null) return { success: false as const, error: progress_invalid_date() };

	const page = String(data.get('page') ?? '').trim();
	const percent = String(data.get('percent') ?? '').trim();
	return logProgress(
		{
			userBookId,
			page: page ? Number(page) : null,
			percent: percent ? Number(percent) : null,
			readingPlaceId: String(data.get('reading_place_id') ?? '') || null,
			note: String(data.get('note') ?? '') || null,
			readAt
		},
		userId
	);
}

export function logProgress(
	input: LogProgressInput,
	userId?: string
): { success: true } | { success: false; error: string } {
	const page = input.page ?? null;
	let percent = input.percent ?? null;
	if (
		(page == null && percent == null) ||
		(page != null && (!Number.isSafeInteger(page) || page < 0)) ||
		(percent != null && (!Number.isFinite(percent) || percent < 0 || percent > 100))
	) {
		return { success: false, error: progress_required() };
	}

	const userBook = getUserBookById(input.userBookId);
	if (!userBook || (userId && userBook.user_id !== userId))
		return { success: false, error: 'Book not found in library' };
	const total = userBook.user_total_pages;
	if (page !== null && total && page > total) {
		return { success: false, error: progress_page_too_high({ total }) };
	}

	// Check that book is in an Active status
	if (userBook.current_status_id) {
		const status = getStatusById(userBook.current_status_id);
		if (status && status.system_category !== 'active') {
			return {
				success: false,
				error: 'Progress can only be logged for books with an Active status'
			};
		}
	}

	// Calculate percent from page if possible
	if (page !== null && userBook.user_total_pages && percent === null) {
		percent = Math.round((page / userBook.user_total_pages) * 10000) / 100;
	}

	const entryId = createProgressEntry({
		user_book_id: input.userBookId,
		page,
		percent,
		reading_place_id: input.readingPlaceId,
		note: input.note,
		created_at: input.readAt
	});

	// Backfilled history must not replace a newer position or announce it as a new milestone.
	if (input.readAt && getLatestProgress(input.userBookId)?.id !== entryId) {
		return { success: true };
	}

	// Update current progress on user_books
	updateUserBook(input.userBookId, {
		current_page: page ?? userBook.current_page,
		current_percent: percent ?? userBook.current_percent
	});

	// Emit activity events (milestone takes priority over generic progress_logged to avoid duplicates)
	const book = getBookById(userBook.book_id);
	if (book) {
		let milestoneEmitted = false;
		if (percent !== null) {
			milestoneEmitted = emitProgressMilestone(
				userBook.user_id,
				input.userBookId,
				userBook.book_id,
				book.original_title,
				percent
			);
		}
		if (!milestoneEmitted) {
			emitProgressLogged(
				userBook.user_id,
				input.userBookId,
				userBook.book_id,
				book.original_title,
				page,
				percent
			);
		}
	}

	log.info('Progress logged', {
		userBookId: input.userBookId,
		page,
		percent
	});

	return { success: true };
}
