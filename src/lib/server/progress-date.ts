// SQLite and the activity charts group by UTC date. Preserve the chosen calendar
// day, even when local midnight and UTC midnight fall on different dates.
export function progressTimestamp(day: string, zone: string, now = new Date()): string | null {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
	const date = new Date(day);
	if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return null;
	let today: string;
	try {
		today = now.toLocaleDateString('sv-SE', { timeZone: zone || 'UTC' });
	} catch {
		return null;
	}
	if (day > today) return null;
	const timestamp = now.toISOString();
	if (day < today) return day + 'T23:59:59Z';
	if (day === timestamp.slice(0, 10)) return timestamp;
	return day + (day > timestamp.slice(0, 10) ? 'T00:00:00Z' : 'T23:59:59Z');
}
