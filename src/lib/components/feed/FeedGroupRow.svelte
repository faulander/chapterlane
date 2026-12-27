<script lang="ts">
	import { BookOpen } from 'svelte-lucide';
	import { href } from '$lib/utils/navigation';
	import * as m from '$lib/paraglide/messages';
	import type { FeedGroup, FeedStep } from '$lib/utils/feed-groups';

	let { group, personal = false }: { group: FeedGroup; personal?: boolean } = $props();

	function stepLabel(step: FeedStep): string {
		switch (step.kind) {
			case 'added':
				return m.feed_step_added();
			case 'started':
				return m.feed_step_started();
			case 'status':
				return step.label;
			case 'progress':
				if (step.page !== null) return m.feed_step_page({ page: String(step.page) });
				if (step.percent !== null) {
					return m.feed_step_percent({ percent: String(Math.round(step.percent)) });
				}
				return m.feed_step_progress();
			case 'finished':
				return m.feed_book_completed({ name: group.actorName });
			case 'other':
				return step.type;
		}
	}

	function timeAgo(dateStr: string): string {
		const date = new Date(dateStr.replace(' ', 'T') + 'Z');
		const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
		const diffHr = Math.floor(diffMin / 60);
		const diffDay = Math.floor(diffHr / 24);

		if (diffMin < 1) return 'just now';
		if (diffMin < 60) return `${diffMin}m ago`;
		if (diffHr < 24) return `${diffHr}h ago`;
		if (diffDay < 7) return `${diffDay}d ago`;
		return date.toLocaleDateString(undefined, { timeZone: personal ? 'UTC' : undefined });
	}
</script>

<a
	href={group.bookId ? href(`/books/${group.bookId}`) : '#'}
	class="group flex min-h-[44px] items-center gap-3 rounded-md px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-800/60"
>
	{#if group.coverUrl}
		<img
			src={group.coverUrl}
			alt={group.bookTitle || ''}
			class="h-11 w-8 shrink-0 rounded-sm object-cover"
		/>
	{:else}
		<div
			class="flex h-11 w-8 shrink-0 items-center justify-center rounded-sm bg-gray-100 dark:bg-gray-800"
		>
			<BookOpen size="14" class="text-gray-400 dark:text-gray-600" />
		</div>
	{/if}

	<div class="min-w-0 flex-1">
		<p class="truncate text-sm font-medium text-gray-900 dark:text-white">
			{group.bookTitle || '?'}
		</p>
		<p class="truncate text-sm text-gray-600 dark:text-gray-400">
			{#if group.finished}
				{m.feed_book_completed({ name: group.actorName })}
			{:else}
				<span class="text-gray-900 dark:text-gray-200">{group.actorName}</span>
				<span aria-hidden="true">·</span>
				{group.steps.map(stepLabel).join(' · ')}
			{/if}
		</p>
	</div>

	<!-- Backdated logs have a day but no real clock time. -->
	{#if !(personal && group.latestAt.endsWith('23:59:59'))}
		<span class="shrink-0 text-xs whitespace-nowrap text-gray-500 dark:text-gray-400">
			{timeAgo(group.latestAt)}
		</span>
	{/if}
</a>
