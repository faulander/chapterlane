import type { PageServerLoad } from './$types';
import { getStats } from '$lib/server/db/stats';

export const load: PageServerLoad = ({ locals, url }) => {
	const today = new Date().toISOString().slice(0, 10);
	const current = Number(today.slice(0, 4));
	const value = url.searchParams.get('year');
	const year =
		value === 'all'
			? null
			: Number(value) >= 1000 && Number(value) <= current && Number.isInteger(Number(value))
				? Number(value)
				: current;
	const scope = url.searchParams.get('authors');
	const authorScope: 'read' | 'wanted' | 'all' =
		scope === 'wanted' || scope === 'all' ? scope : 'read';
	return { ...getStats(locals.user!.id, year, today), authorScope };
};
