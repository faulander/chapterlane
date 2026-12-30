<script lang="ts">
	import { BookOpen } from 'svelte-lucide';
	import { href } from '$lib/utils/navigation';
	import * as m from '$lib/paraglide/messages';
	import QuickProgress from '$lib/components/books/QuickProgress.svelte';
	import StatusQuickSelect from '$lib/components/books/StatusQuickSelect.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{m.currently_reading_title()} | {m.app_name()}</title>
</svelte:head>

<div class="space-y-6">
	<h1 class="text-2xl font-bold text-gray-900 dark:text-white">{m.currently_reading_title()}</h1>

	{#if data.books.length === 0}
		<div
			class="rounded-lg border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900"
		>
			<p class="text-gray-500 dark:text-gray-400">{m.currently_reading_empty()}</p>
		</div>
	{:else}
		<div class="space-y-4">
			{#each data.books as book (book.id)}
				<div
					class="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
				>
					<div class="flex gap-4">
						<a href={href(`/books/${book.book_id}`)} class="shrink-0">
							{#if book.cover_url}
								<img
									src={book.cover_url}
									alt={book.display_title}
									class="h-24 w-16 rounded object-cover"
								/>
							{:else}
								<div
									class="flex h-24 w-16 items-center justify-center rounded bg-gray-100 dark:bg-gray-800"
								>
									<BookOpen size="20" class="text-gray-400" />
								</div>
							{/if}
						</a>
						<div class="flex-1 space-y-2">
							<div class="flex flex-wrap items-start justify-between gap-3">
								<div class="space-y-1">
									<a
										href={href(`/books/${book.book_id}`)}
										class="font-medium text-gray-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
									>
										{book.display_title}
									</a>
									{#if book.authors}
										<p class="text-sm text-gray-500 dark:text-gray-400">{book.authors}</p>
									{/if}
								</div>
								<div class="w-40 shrink-0">
									<StatusQuickSelect
										bookId={book.book_id}
										statuses={data.statuses}
										currentStatusId={book.current_status_id}
										hasTotalPages={!!book.user_total_pages}
										size="sm"
									/>
								</div>
							</div>
							{#if book.current_percent !== null || book.current_page !== null}
								<div class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
									{#if book.current_page !== null}
										<span
											>p. {book.current_page}{book.user_total_pages
												? `/${book.user_total_pages}`
												: ''}</span
										>
									{/if}
									{#if book.current_percent !== null}
										<span>{Math.round(book.current_percent)}%</span>
									{/if}
								</div>
								<div class="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
									<div
										class="h-full rounded-full bg-indigo-500"
										style="width: {Math.min(book.current_percent ?? 0, 100)}%"
									></div>
								</div>
							{/if}

							<QuickProgress
								userBookId={book.id}
								title={book.display_title}
								currentPage={book.current_page}
								currentPercent={book.current_percent}
								totalPages={book.user_total_pages}
								readingPlaces={data.readingPlaces}
							/>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
