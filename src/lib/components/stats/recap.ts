type Cover = { title: string; cover: string | null };
async function image(src: string | null) {
	if (!src) return null;
	const img = new Image();
	img.crossOrigin = 'anonymous';
	img.src = src;
	try {
		return await Promise.race([
			img.decode().then(() => img),
			new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000))
		]);
	} catch {
		return null;
	}
}

export async function downloadRecap(
	period: string,
	heading: string,
	books: Cover[],
	metrics: string[],
	records: string[]
) {
	const canvas = document.createElement('canvas');
	canvas.width = 1080;
	canvas.height = 1350;
	const ctx = canvas.getContext('2d')!;
	const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
	gradient.addColorStop(0, '#181634');
	gradient.addColorStop(0.65, '#433890');
	gradient.addColorStop(1, '#17243c');
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, 1080, 1350);
	ctx.textAlign = 'center';
	function line(text: string, y: number, size: number, color = '#ffffff') {
		ctx.fillStyle = color;
		ctx.font = 'bold ' + size + 'px sans-serif';
		ctx.fillText(text, 540, y, 960);
	}
	line(period, 115, 44, '#c4b5fd');
	line(heading, 218, 84);
	const picks = books.slice(0, 8);
	const images = await Promise.all(picks.map((b) => image(b.cover)));
	const columns = Math.min(4, picks.length);
	picks.forEach((book, i) => {
		const img = images[i];
		const x =
			540 +
			((i % columns) - (Math.min(columns, picks.length - 4 * Math.floor(i / 4)) - 1) / 2) * 220 -
			100;
		const y = (picks.length > 4 ? 290 : 435) + Math.floor(i / 4) * 302;
		ctx.fillStyle = ['#a94e5f', '#225a64', '#8b5639', '#37315c'][i % 4];
		ctx.fillRect(x, y, 200, 280);
		if (img) ctx.drawImage(img, x, y, 200, 280);
		else {
			ctx.fillStyle = 'white';
			ctx.font = 'bold 23px Georgia';
			const lines = book.title.match(/.{1,14}(?:\s|$)|.{1,14}/gu) ?? [];
			lines.slice(0, 7).forEach((s, j) => ctx.fillText(s, x + 100, y + 58 + j * 28, 180));
		}
	});
	line(metrics.join('   ·   '), 980, 58);
	records.slice(0, 3).forEach((s, i) => line(s, 1065 + i * 58, 36, '#e0e7ff'));
	line('ChapterLane', 1290, 34, '#c4b5fd');
	const a = document.createElement('a');
	a.href = canvas.toDataURL('image/png');
	a.download = 'ChapterLane-' + period + '.png';
	a.click();
}
