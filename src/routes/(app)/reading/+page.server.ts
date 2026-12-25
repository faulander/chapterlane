import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getUserBooks } from '$lib/server/db/library';
import { getUserReadingPlaces } from '$lib/server/db/reading-places';
import { getStatusesForUser } from '$lib/server/db/statuses';
import { logManualProgress } from '$lib/server/services/progress-service';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user!;
	const books = getUserBooks(user.id, { statusCategory: 'active' });
	const readingPlaces = getUserReadingPlaces(user.id);
	const statuses = getStatusesForUser(user.id);
	return { books, readingPlaces, statuses };
};

export const actions: Actions = {
	logProgress: async ({ request, locals }) => {
		const data = await request.formData();
		const userBookId = String(data.get('user_book_id') ?? '');
		if (!userBookId) return fail(400, { error: 'Book required' });

		const result = logManualProgress(locals.user!.id, userBookId, data);
		if (!result.success) return fail(400, { error: result.error });
	}
};
