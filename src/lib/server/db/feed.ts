import type { ActivityEvent } from '$lib/types';
import { getDb } from './connection';
import { generateId } from '../utils/crypto';

export function createActivityEvent(data: {
	actor_user_id: string;
	event_type: string;
	object_type: string;
	object_id: string;
	visibility?: string;
	payload_json?: string | null;
}): string {
	const id = generateId();
	getDb()
		.prepare(
			`INSERT INTO activity_events (id, actor_user_id, event_type, object_type, object_id, visibility, payload_json)
			VALUES (?, ?, ?, ?, ?, ?, ?)`
		)
		.run(
			id,
			data.actor_user_id,
			data.event_type,
			data.object_type,
			data.object_id,
			data.visibility || 'friends',
			data.payload_json || null
		);
	return id;
}

export interface FeedEvent extends ActivityEvent {
	actor_username: string;
	actor_display_name: string | null;
	book_id: string | null;
	book_title: string | null;
	book_cover_url: string | null;
	series_name: string | null;
	series_position: number | null;
}

function feedSelect(source: 'activity_events' | 'personal_events') {
	return `
	SELECT ae.*,
		u.username as actor_username,
		u.display_name as actor_display_name,
		COALESCE(ub.book_id, json_extract(ae.payload_json, '$.book_id')) as book_id,
		COALESCE(btt.translated_title, b.original_title, b2.original_title) as book_title,
		COALESCE(b.cover_url, b2.cover_url) as book_cover_url,
		rl.title as series_name,
		rli.position as series_position
	FROM ${source} ae
	JOIN users u ON u.id = ae.actor_user_id
	LEFT JOIN user_books ub ON ub.id = ae.object_id AND ae.object_type = 'user_book'
	LEFT JOIN books b ON b.id = ub.book_id
	LEFT JOIN books b2 ON b2.id = json_extract(ae.payload_json, '$.book_id') AND ub.book_id IS NULL
	LEFT JOIN book_title_translations btt ON btt.book_id = COALESCE(ub.book_id, json_extract(ae.payload_json, '$.book_id'))
		AND btt.language_code = (SELECT preferred_language FROM users WHERE id = ae.actor_user_id)
	LEFT JOIN reading_list_items rli ON rli.book_id = COALESCE(ub.book_id, json_extract(ae.payload_json, '$.book_id'))
	LEFT JOIN reading_lists rl ON rl.id = rli.list_id AND rl.user_id = ae.actor_user_id
`;
}

const FEED_SELECT = feedSelect('activity_events');

export function getFeedForUser(
	userId: string,
	limit: number = 30,
	offset: number = 0
): FeedEvent[] {
	return getDb()
		.prepare(
			`${FEED_SELECT}
			JOIN friendships f ON f.friend_user_id = ae.actor_user_id AND f.user_id = ?
			WHERE ae.visibility IN ('friends', 'public')
			AND ae.actor_user_id NOT IN (SELECT blocked_user_id FROM blocks WHERE blocker_user_id = ?)
			ORDER BY ae.created_at DESC
			LIMIT ? OFFSET ?`
		)
		.all(userId, userId, limit, offset) as FeedEvent[];
}

export function getUserEvents(userId: string, limit: number = 20): FeedEvent[] {
	return getDb()
		.prepare(
			`${FEED_SELECT}
			WHERE ae.actor_user_id = ?
			ORDER BY ae.created_at DESC LIMIT ?`
		)
		.all(userId, limit) as FeedEvent[];
}

// Only for the signed-in reader. Social events record posting time and may round
// to a milestone or omit backfills. Reading history has the actual dates and values.
export function getPersonalActivity(userId: string, limit: number): FeedEvent[] {
	return getDb()
		.prepare(
			`WITH personal_events AS (
				SELECT id, actor_user_id, event_type, object_type, object_id, visibility,
					payload_json, created_at
				FROM activity_events
				WHERE actor_user_id = ? AND event_type NOT IN ('progress_logged', 'progress_milestone')
				UNION ALL
				SELECT 'reading:' || pe.id, ub.user_id, 'progress_logged', 'user_book', ub.id, 'private',
					json_object('page', pe.page, 'percent', pe.percent), pe.created_at
				FROM user_books ub JOIN progress_entries pe ON pe.user_book_id = ub.id
				WHERE ub.user_id = ?
			)
			${feedSelect('personal_events')}
			ORDER BY ae.created_at DESC LIMIT ?`
		)
		.all(userId, userId, limit) as FeedEvent[];
}
