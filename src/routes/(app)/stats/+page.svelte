<script lang="ts">
	import './stats.css';
	import { href } from '$lib/utils/navigation';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import {
		ChevronLeft,
		ChevronRight,
		Download,
		Flame,
		Trophy,
		BookOpen,
		Timer,
		Hourglass,
		CalendarDays,
		Feather
	} from 'svelte-lucide';
	import ChartCanvas from '$lib/components/stats/ChartCanvas.svelte';
	import Activity from '$lib/components/stats/Activity.svelte';
	import { downloadRecap } from '$lib/components/stats/recap';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
	type Book = PageData['books'][number];
	const locale = getLocale();
	const number = (n: number) => n.toLocaleString(locale);
	const signed = (n: number) => n.toLocaleString(locale, { signDisplay: 'exceptZero' });
	const count = (n: number) => (n === 1 ? m.stats_one() : m.stats_books({ n: number(n) }));
	const duration = (n: number) => (n === 1 ? m.stats_day() : m.stats_days({ n }));
	const date = (day: string, options: Intl.DateTimeFormatOptions) =>
		new Date(day).toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
	const month = (s: string) => date(s + '-01', { month: 'long', year: 'numeric' });
	const months = Array.from({ length: 12 }, (_, i) =>
		date('2024-' + String(i + 1).padStart(2, '0') + '-01', { month: 'short' })
	);
	const weekdays = Array.from({ length: 7 }, (_, i) =>
		date('2024-01-0' + (i + 1), { weekday: 'long' })
	);
	const paths = (year: number | null, scope = data.authorScope) =>
		href('/stats?year=' + (year ?? 'all') + '&authors=' + scope);
	const y = $derived(data.year ?? data.current);
	const period = $derived(data.year ? String(data.year) : m.stats_all());
	const heading = $derived(data.year ? m.stats_year() : m.stats_life());
	const covers = $derived([...data.books].sort((a, b) => Number(!!b.cover) - Number(!!a.cover)));
	const hero = $derived(covers.slice(0, 5));
	const timed = $derived(data.books.filter((b) => b.days).sort((a, b) => a.days! - b.days!));
	const longest = $derived(
		data.books.filter((b) => b.pages).sort((a, b) => b.pages! - a.pages!)[0]
	);
	const top = $derived(data.authors[0]);
	const records = $derived(
		[
			{
				icon: BookOpen,
				label: m.stats_long(),
				book: longest,
				value: longest ? m.stats_pages({ n: number(longest.pages!) }) : ''
			},
			{
				icon: Timer,
				label: m.stats_fast(),
				book: timed[0],
				value: timed.length ? duration(timed[0].days!) : ''
			},
			{
				icon: Hourglass,
				label: m.stats_slow(),
				book: timed.at(-1),
				value: timed.length > 1 ? duration(timed.at(-1)!.days!) : ''
			},
			{
				icon: CalendarDays,
				label: m.stats_month(),
				title: data.bestMonth ? month(data.bestMonth.month) : '',
				value: data.bestMonth ? m.stats_pages({ n: number(data.bestMonth.pages) }) : '',
				detail: data.bestMonth ? `(${count(data.bestMonth.books)})` : ''
			},
			{
				icon: Feather,
				label: m.stats_author(),
				title: top?.name,
				value: top ? count(top.count) : ''
			},
			{
				icon: Flame,
				label: m.stats_best(),
				title: '',
				value: data.longest ? duration(data.longest) : ''
			}
		].filter((r) => r.value)
	);
	const finishDays = $derived.by(() => {
		const totals = Array<number>(7).fill(0);
		for (const b of data.books) if (b.finish) totals[(new Date(b.finish).getUTCDay() + 6) % 7]++;
		return totals;
	});
	function favorite(values: number[]) {
		const max = Math.max(...values);
		return weekdays.filter((_, i) => values[i] === max).join(', ');
	}
	const groups = $derived(
		Object.entries(Object.groupBy(data.books, (b) => b.finish?.slice(0, 7) ?? ''))
	);
	const views = [m.stats_covers(), m.stats_spines(), m.stats_timeline()];
	let view = $state(0);
	const modes = [
		m.stats_cumulative(),
		m.stats_pages_read(),
		m.stats_books_completed(),
		m.stats_rhythm()
	];
	let mode = $state(0);
	function cumulative(values: number[]) {
		let total = 0;
		return values.map((v) => (total += v));
	}
	const chart = $derived.by(() => {
		const yearly = data.year !== null;
		const labels = mode === 3 ? weekdays : yearly ? months : data.annual.map((a) => a.year);
		const pages = yearly ? data.months : data.annual.map((a) => a.pages);
		const books = yearly ? data.finishes : data.annual.map((a) => a.books);
		const end =
			yearly && data.year === data.current ? Number(data.today.slice(5, 7)) : labels.length;
		const values = [cumulative(pages), pages, books, data.weekdays][mode];
		const datasets = [
			{
				label: period,
				data: values.slice(0, end),
				borderColor: '#818cf8',
				backgroundColor: '#818cf8',
				borderRadius: 5
			}
		];
		if (yearly && mode === 0)
			datasets.push({
				label: String(data.year! - 1),
				data: cumulative(data.previous),
				borderColor: '#2bb89d',
				backgroundColor: '#2bb89d',
				borderRadius: 5
			});
		return { labels, datasets };
	});
	const sizes = ['1–199', '200–399', '400–599', '600–999', '1000+'];
	const statuses: Record<string, string> = {
		planned: m.status_planned(),
		active: m.status_active(),
		paused: m.status_paused(),
		completed: m.status_completed(),
		dropped: m.status_dropped()
	};
	const scopes = [
		{ key: 'read', label: m.stats_authors_scope_read() },
		{ key: 'wanted', label: m.stats_authors_scope_wanted() },
		{ key: 'all', label: m.stats_authors_scope_all() }
	] as const;
	let busy = $state(false),
		failed = $state(false);
	async function download() {
		busy = true;
		failed = false;
		try {
			await downloadRecap(
				period,
				heading,
				covers.length
					? covers
					: [...new Set(data.activity.flatMap((a) => a.titles))]
							.slice(0, 8)
							.map((title) => ({ title, cover: null })),
				[count(data.books.length), m.stats_pages({ n: number(data.pages) })],
				[
					top ? m.stats_author() + ' · ' + top.name : '',
					longest ? m.stats_long() + ' · ' + longest.title : '',
					m.stats_best() + ' · ' + duration(data.longest)
				].filter(Boolean)
			);
		} catch {
			failed = true;
		} finally {
			busy = false;
		}
	}
	const colors = ['#864153', '#265966', '#795739', '#413c70', '#2e6958'];
</script>

<svelte:head><title>{m.nav_stats()} | {m.app_name()}</title></svelte:head>

{#snippet cover(book: Book)}
	<span class="cover" style:background={colors[book.id.charCodeAt(0) % 5]}>
		<span>{book.title}</span>
		{#if book.cover}<img
				src={book.cover}
				alt=""
				loading="lazy"
				onerror={(e) => e.currentTarget.setAttribute('hidden', '')}
			/>{/if}
	</span>
{/snippet}
{#snippet bars(rows: { name: string; count: number }[])}
	{@const max = Math.max(1, ...rows.map((r) => r.count))}
	{#each rows as row (row)}
		<div class="mt-3 text-sm">
			<div class="flex justify-between gap-2">
				<span class="break-words">{row.name}</span><b>{number(row.count)}</b>
			</div>
			<div class="mt-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800">
				<div
					class="h-full rounded-full bg-indigo-500"
					style:width={(row.count / max) * 100 + '%'}
				></div>
			</div>
		</div>
	{:else}<p class="muted">{m.stats_authors_none()}</p>{/each}
{/snippet}
<div class="reading-stats space-y-5 text-gray-900 dark:text-gray-100">
	<header class="flex flex-wrap items-center justify-between gap-3">
		<h1 class="text-2xl font-bold">{m.nav_stats()}</h1>
		<nav aria-label={m.stats_period()} class="tabs">
			{#if y > 1000}<a href={paths(y - 1)} aria-label={String(y - 1)}><ChevronLeft size="17" /></a
				>{/if}
			<a href={paths(y)} aria-current={data.year ? 'true' : undefined}>{y}</a>
			{#if y < data.current}<a href={paths(y + 1)} aria-label={String(y + 1)}
					><ChevronRight size="17" /></a
				>{/if}
			<a href={paths(null)} aria-current={!data.year ? 'true' : undefined}>{m.stats_all()}</a>
		</nav>
	</header>
	<section class="hero">
		{#if hero[0]?.cover}<img class="wash" alt="" src={hero[0].cover} />{/if}
		<div class="relative">
			<div class="text-xs font-bold tracking-[.2em] text-indigo-200 uppercase">{period}</div>
			<h2 class="my-3 font-serif text-4xl tracking-tight sm:text-5xl">{heading}</h2>
			<div class="flex flex-wrap gap-x-6 gap-y-2">
				{#each [[number(data.books.length), m.stats_books_completed()], [number(data.pages), m.stats_pages_read()], [data.average ?? '—', m.stats_avg_pages()]] as metric (metric[1])}
					<div>
						<b class="text-2xl">{metric[0]}</b>
						<div class="text-xs text-indigo-100">{metric[1]}</div>
					</div>
				{/each}
			</div>
			{#if data.year && (data.priorCount || data.books.length)}<p
					class="mt-4 text-sm text-indigo-100"
				>
					{m.stats_compare({
						change: signed(data.books.length - data.priorCount),
						year: data.year - 1
					})}
				</p>{/if}
			{#if data.books.length || data.activity.length}
				<button
					class="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-indigo-100"
					disabled={busy}
					onclick={download}><Download size="16" />{busy ? '…' : m.stats_share()}</button
				>
				{#if failed}<p role="alert">{m.stats_error()}</p>{/if}
			{:else}<p class="mt-5">{m.stats_empty()}</p>{/if}
		</div>
		{#if hero.length}
			<div class="fan">
				{#each hero as book, i (book.id)}
					{@const offset = i - (hero.length - 1) / 2}
					<a
						href={href('/books/' + book.id)}
						aria-label={book.title}
						style:transform={'translate(' +
							offset * 38 +
							'%,' +
							Math.abs(offset) * 6 +
							'%) rotate(' +
							offset * 9 +
							'deg)'}
						style:z-index={5 - Math.abs(Math.round(offset))}>{@render cover(book)}</a
					>
				{/each}
			</div>{/if}
	</section>
	{#if data.activity.length}
		<section class="panel">
			{#key period}<Activity activity={data.activity} year={data.year} today={data.today} />{/key}
			<div
				class="mt-4 grid grid-cols-2 gap-4 border-t border-gray-200 pt-4 sm:grid-cols-4 dark:border-gray-800"
			>
				{#each [...(!data.year || data.year === data.current ? [[m.stats_streak(), duration(data.streak)]] : []), [m.stats_best(), duration(data.longest)], [m.stats_active(), data.activity.length], [m.stats_favorite(), favorite(data.weekdays)]] as metric (metric[0])}
					<div>
						<p class="muted">{metric[0]}</p>
						<strong>{metric[1]}</strong>
					</div>
				{/each}
			</div>
		</section>
	{/if}
	{#if data.activity.length || data.books.length}
		<div class="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
			{#if data.activity.length}
				<section class="panel min-w-0">
					<h2>{m.stats_pace()}</h2>
					<div class="tabs my-3">
						{#each modes as label, i (label)}<button
								aria-pressed={mode === i}
								onclick={() => (mode = i)}>{label}</button
							>{/each}
					</div>
					<ChartCanvas
						class="h-64"
						type={mode === 0 ? 'line' : 'bar'}
						data={chart}
						options={{
							plugins: { legend: { display: chart.datasets.length > 1 } },
							scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
						}}
					/>
				</section>{/if}
			<section class="panel">
				<h2 class="flex items-center gap-2">
					<Trophy size="19" class="text-amber-500" />{m.stats_records()}
				</h2>
				{#each records as r (r.label)}
					{@const Icon = r.icon}
					<div class="mt-4 flex items-center gap-3">
						{#if r.book}<a
								class="w-8 shrink-0"
								href={href('/books/' + r.book.id)}
								aria-label={r.book.title}>{@render cover(r.book)}</a
							>
						{:else}<span
								class="rounded-lg bg-indigo-100 p-2 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
								><Icon size="16" /></span
							>{/if}
						<div class="min-w-0 flex-1">
							<p class="muted">{r.label}</p>
							<p class="truncate text-sm font-semibold" title={r.book?.title ?? r.title}>
								{r.book?.title ?? r.title}
							</p>
						</div>
						<div class="text-right text-sm">
							<b>{r.value}</b>
							{#if r.detail}<span class="block text-xs text-gray-500 dark:text-gray-400"
									>{r.detail}</span
								>{/if}
						</div>
					</div>
				{/each}
			</section>
		</div>
	{/if}
	{#if data.books.length}
		<section class="panel">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2>{m.stats_shelf()}</h2>
				<div class="tabs">
					{#each views as label, i (label)}<button
							aria-pressed={view === i}
							onclick={() => (view = i)}>{label}</button
						>{/each}
				</div>
			</div>
			<div class="mt-5 flex flex-wrap gap-6">
				{#each groups as [key, items] (key)}
					<div class:min-w-full={view === 2}>
						<h3 class="muted mb-2">{key ? month(key) : m.stats_undated()}</h3>
						<div
							class="flex flex-wrap items-end"
							class:gap-3={view === 0}
							class:flex-col={view === 2}
						>
							{#each items ?? [] as b (b.id)}
								<a
									href={href('/books/' + b.id)}
									title={b.title}
									aria-label={b.title}
									class="transition-transform hover:-translate-y-1 motion-reduce:transition-none"
									class:w-20={view === 0}
									class:w-full={view === 2}
								>
									{#if view === 0}{@render cover(b)}
									{:else if view === 1}<span
											class="spine"
											style:height={132 + Math.min(50, (b.pages ?? 200) / 12) + 'px'}
											style:background={colors[b.id.charCodeAt(0) % 5]}>{b.title}</span
										>
									{:else}<div
											class="flex items-center gap-3 border-l-2 border-indigo-300 py-2 pl-4 text-sm"
										>
											{#if b.finish}<span class="muted"
													>{date(b.finish, { day: 'numeric', month: 'short' })}</span
												>{/if}
											<div class="w-8 shrink-0">{@render cover(b)}</div>
											<b class="flex-1">{b.title}</b>{#if b.pages}<span class="muted"
													>{m.stats_pages({ n: b.pages })}</span
												>{/if}
										</div>{/if}
								</a>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		</section>
		<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
			{#if data.year || finishDays.some(Boolean)}
				<section class="panel">
					<h2>{m.stats_insights()}</h2>
					{#if data.year && data.newAuthors}<p class="mt-4 text-sm">
							{data.newAuthors === 1 ? m.stats_new_one() : m.stats_new({ n: data.newAuthors })}
						</p>{/if}
					{#if finishDays.some(Boolean)}<p class="muted mt-4">{m.stats_weekday()}</p>
						<strong>{favorite(finishDays)}</strong>{/if}
					{#if data.year && data.average && data.priorAverage && data.average !== data.priorAverage}
						<p class="mt-4 text-sm">
							{m.stats_delta({ year: data.year - 1, n: signed(data.average - data.priorAverage) })}
						</p>{/if}
				</section>
			{/if}
			{#if data.year && data.authors.length}<section class="panel">
					<h2>{m.stats_top_authors()}</h2>
					{@render bars(data.authors)}
				</section>{/if}
			<section class="panel">
				<h2>{m.stats_by_language()}</h2>
				{@render bars(data.languages.map((r) => ({ ...r, name: r.name.toUpperCase() })))}
			</section>
			{#if data.average}<section class="panel">
					<h2>{m.stats_sizes()}</h2>
					{@render bars(data.buckets.map((count, i) => ({ name: sizes[i], count })))}
				</section>{/if}
			{#if data.places.length}<section class="panel">
					<h2>{m.stats_place()}</h2>
					{@render bars(data.places)}
				</section>{/if}
		</div>
	{:else if data.places.length}<section class="panel">
			<h2>{m.stats_place()}</h2>
			{@render bars(data.places)}
		</section>{/if}
	<h2 class="pt-3 text-xl font-bold">{m.stats_library()} · {count(data.library.total)}</h2>
	<div class="grid gap-5 sm:grid-cols-2">
		<section class="panel">
			<h2>{m.stats_breakdown()}</h2>
			{@render bars(
				data.library.statuses.map((r) => ({ ...r, name: statuses[r.name] ?? m.stats_unknown() }))
			)}
		</section>
		<section class="panel">
			<h2>{m.stats_top_authors()}</h2>
			<nav class="tabs mt-3">
				{#each scopes as scope (scope.key)}<a
						data-sveltekit-noscroll
						href={paths(data.year, scope.key)}
						aria-current={data.authorScope === scope.key ? 'true' : undefined}>{scope.label}</a
					>{/each}
			</nav>
			{@render bars(data.library.authors[data.authorScope])}
		</section>
	</div>
</div>

<style>
	.hero {
		position: relative;
		isolation: isolate;
		overflow: hidden;
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 1rem;
		border-radius: 1.25rem;
		padding: clamp(1.5rem, 4vw, 3rem);
		background: linear-gradient(115deg, #16142f, #393176 65%, #215562);
		color: white;
	}
	.wash {
		position: absolute;
		inset: 0 0 0 auto;
		width: 65%;
		height: 100%;
		object-fit: cover;
		filter: blur(48px);
		opacity: 0.48;
		z-index: -1;
		mask-image: linear-gradient(to right, transparent, black);
	}
	.fan {
		display: grid;
		place-items: center;
		flex: 1;
		min-width: 220px;
		padding-block: 1rem 2rem;
		container-type: inline-size;
	}
	.fan a {
		grid-area: 1/1;
		width: min(32cqw, 136px);
		box-shadow: 0 14px 18px #09051b66;
	}
	.fan a:hover,
	.fan a:focus-visible {
		z-index: 10 !important;
		translate: 0 -8px;
	}
	.cover {
		position: relative;
		display: grid;
		place-items: center;
		width: 100%;
		aspect-ratio: 2/3;
		overflow: hidden;
		border-radius: 3px 6px 6px 3px;
		box-shadow: 0 3px 7px #0002;
		color: white;
		container-type: inline-size;
	}
	.cover span {
		padding: 10%;
		font: bold 12cqw Georgia;
		text-align: center;
		overflow-wrap: anywhere;
	}
	.cover img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.cover:after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, #0004, transparent 4%, #fff3 6%, transparent 10%);
	}
	.spine {
		display: block;
		writing-mode: vertical-rl;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		padding: 12px 8px;
		color: white;
		font: bold 13px Georgia;
		border-radius: 4px;
		box-shadow:
			inset 3px 0 6px #0005,
			inset -2px 0 3px #fff3;
		border-block: 1px solid #0003;
	}
</style>
