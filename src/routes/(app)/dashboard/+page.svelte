<script lang="ts">
	import { onMount } from 'svelte';
	import { BookOpen } from 'svelte-lucide';
	import { href } from '$lib/utils/navigation';
	import { getLocale } from '$lib/paraglide/runtime';
	import * as m from '$lib/paraglide/messages';
	import { dayKey, dayRelation } from '$lib/utils/feed-groups';
	import QuickProgress from '$lib/components/books/QuickProgress.svelte';
	import FeedGroupRow from '$lib/components/feed/FeedGroupRow.svelte';
	import YearBand from '$lib/components/dashboard/YearBand.svelte';

	let { data, form } = $props();

	// Day boundaries are UTC while rendering on the server and switch to the viewer's own
	// timezone after mount, so the first client render matches the server HTML.
	let local = $state(false);
	onMount(() => {
		local = true;
	});

	function dayHeading(key: string, now: Date): string {
		const relation = dayRelation(key, now, local);
		if (relation === 'today') return m.feed_day_today();
		if (relation === 'yesterday') return m.feed_day_yesterday();
		return new Intl.DateTimeFormat(getLocale(), {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			timeZone: 'UTC'
		}).format(new Date(key + 'T00:00:00Z'));
	}

	const feedRows = $derived.by(() => {
		const now = new Date();
		let previousKey = '';
		return data.feed.map((group) => {
			// A selected reading date must not move to tomorrow when displayed east of UTC.
			const key = dayKey(group.latestAt, local && !data.ownFeed);
			const heading = key === previousKey ? null : dayHeading(key, now);
			previousKey = key;
			return { group, heading };
		});
	});
</script>

<svelte:head>
	<title>{m.nav_dashboard()} | {m.app_name()}</title>
</svelte:head>

<!-- On phones the current books come first, so logging progress needs no scrolling. -->
<div class="flex flex-col gap-8">
	<YearBand
		stats={data.stats}
		activity={data.yearActivity}
		today={data.today}
		goalError={!!form?.goalError}
	/>

	<div class="contents gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem]">
		<div class="contents lg:block lg:space-y-8">
			<section aria-labelledby="reading-now" class="order-first lg:order-none">
				<div class="mb-3 flex items-center justify-between gap-3">
					<h2 id="reading-now" class="text-sm font-semibold text-gray-900 dark:text-white">
						{m.dash_reading_now()}
					</h2>
					<a
						href={href('/books?status=active')}
						class="inline-flex min-h-[44px] items-center text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
					>
						{m.my_books_title()}
					</a>
				</div>

				{#if data.activeBooks.length === 0}
					<p class="text-sm text-gray-600 dark:text-gray-400">{m.currently_reading_empty()}</p>
				{:else}
					<ul class="space-y-3">
						{#each data.activeBooks as book (book.id)}
							{@const percent = Math.min(100, Math.round(book.current_percent ?? 0))}
							<li
								class="space-y-3 rounded-lg border border-gray-200 bg-white p-3 hover:border-gray-300 dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
							>
								<a href={href(`/books/${book.book_id}`)} class="group flex gap-4">
									{#if book.cover_url}
										<img
											src={book.cover_url}
											alt=""
											class="h-24 w-16 shrink-0 rounded-sm object-cover"
										/>
									{:else}
										<div
											class="flex h-24 w-16 shrink-0 items-center justify-center rounded-sm bg-gray-100 dark:bg-gray-800"
										>
											<BookOpen size="20" class="text-gray-400 dark:text-gray-600" />
										</div>
									{/if}
									<div class="min-w-0 flex-1 self-center">
										<p class="truncate font-medium text-gray-900 dark:text-white">
											{book.display_title}
										</p>
										{#if book.authors}
											<p class="truncate text-sm text-gray-600 dark:text-gray-400">
												{book.authors}
											</p>
										{/if}
										<div class="mt-3 flex items-center gap-3">
											<div
												class="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
												role="progressbar"
												aria-valuemin="0"
												aria-valuemax="100"
												aria-valuenow={percent}
												aria-label={book.display_title}
											>
												<div
													class="h-full rounded-full bg-indigo-500"
													style="width: {percent}%"
												></div>
											</div>
											<span
												class="w-9 text-right text-sm text-gray-600 tabular-nums dark:text-gray-400"
												>{percent}%</span
											>
										</div>
									</div>
								</a>
								<QuickProgress
									userBookId={book.id}
									title={book.display_title}
									currentPage={book.current_page}
									currentPercent={book.current_percent}
									totalPages={book.user_total_pages}
									readingPlaces={data.readingPlaces}
								/>
							</li>
						{/each}
					</ul>
				{/if}
			</section>

			{#if data.stats.recentlyFinished.length > 0}
				<section aria-labelledby="finished-lately">
					<h2 id="finished-lately" class="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
						{m.dash_solo_recent()}
					</h2>
					<div class="flex gap-2 overflow-x-auto pb-1">
						{#each data.stats.recentlyFinished as book (book.book_id)}
							<a
								href={href(`/books/${book.book_id}`)}
								title={book.title}
								class="shrink-0 transition-transform hover:-translate-y-0.5"
							>
								{#if book.cover_url}
									<img
										src={book.cover_url}
										alt={book.title}
										class="h-24 w-16 rounded-sm object-cover shadow-sm"
									/>
								{:else}
									<div
										class="flex h-24 w-16 items-center justify-center rounded-sm bg-gray-100 shadow-sm dark:bg-gray-800"
										role="img"
										aria-label={book.title}
									>
										<BookOpen size="20" class="text-gray-400 dark:text-gray-600" />
									</div>
								{/if}
							</a>
						{/each}
					</div>
				</section>
			{/if}
		</div>

		<section aria-labelledby="activity">
			<h2 id="activity" class="mb-3 text-sm font-semibold text-gray-900 dark:text-white">
				{data.ownFeed ? m.feed_own_activity() : m.nav_friends()}
			</h2>
			{#if data.feed.length === 0}
				<p class="text-sm text-gray-600 dark:text-gray-400">{m.feed_empty()}</p>
			{:else}
				<div>
					{#each feedRows as { group, heading } (group.id)}
						{#if heading}
							<p
								class="mt-4 mb-1 px-2 text-xs font-medium text-gray-500 first:mt-0 dark:text-gray-400"
							>
								{heading}
							</p>
						{/if}
						<FeedGroupRow {group} personal={data.ownFeed} {local} />
					{/each}
					{#if data.showMore}
						<a
							href={href(`/dashboard?feed=${data.showMore.nextLimit}`)}
							data-sveltekit-noscroll
							class="mt-2 flex min-h-[44px] items-center px-2 text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
						>
							{m.feed_show_more({ count: String(data.showMore.count) })}
						</a>
					{/if}
				</div>
			{/if}
		</section>
	</div>
</div>
