<script lang="ts">
	import { enhance } from '$app/forms';
	import { getLocale } from '$lib/paraglide/runtime';
	import * as m from '$lib/paraglide/messages';
	import type { SoloStats } from '$lib/server/db/dashboard-stats';
	import { buildYearCalendar, type CalendarDay, type YearActivity } from '$lib/utils/year-calendar';

	let {
		stats,
		activity,
		today,
		goalError = false
	}: { stats: SoloStats; activity: YearActivity; today: string; goalError?: boolean } = $props();

	let editingGoal = $state(false);

	const months = $derived(buildYearCalendar(stats.year, activity, today));
	const daysRead = $derived(Object.keys(activity.pages).length);
	const monthFormat = $derived(
		new Intl.DateTimeFormat(getLocale(), { month: 'short', timeZone: 'UTC' })
	);
	const dayFormat = $derived(
		new Intl.DateTimeFormat(getLocale(), {
			weekday: 'short',
			day: 'numeric',
			month: 'short',
			timeZone: 'UTC'
		})
	);

	const levelClass = [
		'bg-gray-100 dark:bg-gray-800',
		'bg-indigo-200 dark:bg-indigo-800',
		'bg-indigo-400 dark:bg-indigo-600',
		'bg-indigo-600 dark:bg-indigo-400'
	];

	function cellClass(day: CalendarDay): string {
		const parts = [
			'aspect-square transition-all duration-150 hover:z-10 hover:scale-110 cursor-help'
		];
		if (day.finishedTitles.length > 0)
			parts.push('rounded-full bg-gray-900 shadow-sm dark:bg-white');
		else parts.push('rounded-[3px]', levelClass[day.level]);
		if (day.future) parts.push('opacity-40');
		if (day.today) parts.push('outline outline-2 outline-offset-1 outline-indigo-500');
		return parts.join(' ');
	}

	function cellTitle(day: CalendarDay): string {
		const date = dayFormat.format(new Date(`${day.date}T00:00:00Z`));
		const parts = [date];
		if (day.pages > 0) parts.push(m.dash_year_day_pages({ count: String(day.pages) }));
		for (const title of day.finishedTitles) parts.push(m.dash_year_day_finished({ title }));
		return parts.join(' · ');
	}

	const booksLabel = $derived(
		stats.goal === null
			? m.dash_year_books({ count: String(stats.booksFinishedThisYear) })
			: m.dash_year_books_goal({
					count: String(stats.booksFinishedThisYear),
					goal: String(stats.goal)
				})
	);
</script>

<section class="space-y-3">
	<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
		<h1 class="text-2xl font-bold text-gray-900 dark:text-white">
			{m.dash_year_title({ year: String(stats.year) })}
		</h1>
		<p class="text-sm text-gray-600 dark:text-gray-400">
			{booksLabel}
			{#if stats.streak > 0}
				<span aria-hidden="true">·</span> {m.dash_year_streak({ count: String(stats.streak) })}
			{/if}
			<span aria-hidden="true">·</span>
			{m.dash_year_week({ count: String(stats.daysReadThisWeek) })}
		</p>
	</div>

	<div class="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
		<div
			role="img"
			aria-label={m.dash_year_aria({
				year: String(stats.year),
				days: String(daysRead),
				books: String(stats.booksFinishedThisYear)
			})}
			class="grid grid-cols-3 gap-x-5 gap-y-6 sm:grid-cols-4 lg:grid-cols-6"
		>
			{#each months as month (month.month)}
				<div>
					<p
						class="mb-2 text-xs font-medium tracking-wide text-gray-500 uppercase dark:text-gray-400"
					>
						{monthFormat.format(new Date(Date.UTC(stats.year, month.month, 1)))}
					</p>
					<div class="grid grid-cols-7 gap-1">
						{#each Array(month.offset).keys() as index (index)}
							<span></span>
						{/each}
						{#each month.days as day (day.date)}
							<span class={cellClass(day)} title={cellTitle(day)}></span>
						{/each}
					</div>
				</div>
			{/each}
		</div>

		<div
			class="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600 dark:text-gray-400"
			aria-hidden="true"
		>
			<span class="inline-flex items-center gap-1.5"
				><i class="size-2.5 rounded-[3px] bg-indigo-200 dark:bg-indigo-800"
				></i>{m.dash_year_legend_read()}</span
			>
			<span class="inline-flex items-center gap-1.5"
				><i class="size-2.5 rounded-[3px] bg-indigo-600 dark:bg-indigo-400"
				></i>{m.dash_year_legend_more()}</span
			>
			<span class="inline-flex items-center gap-1.5"
				><i class="size-2.5 rounded-full bg-gray-900 dark:bg-white"
				></i>{m.dash_year_legend_finished()}</span
			>
		</div>

		<details
			class="mt-3 text-xs"
			open={editingGoal || goalError}
			ontoggle={(e) => (editingGoal = e.currentTarget.open)}
		>
			<summary
				class="inline-flex min-h-[44px] cursor-pointer items-center font-medium text-indigo-600 dark:text-indigo-400"
			>
				{stats.goal === null ? m.dash_solo_goal_set() : m.dash_solo_goal_change()}
			</summary>
			<form
				method="POST"
				action="?/setGoal"
				class="space-y-1"
				use:enhance={() =>
					async ({ result, update }) => {
						await update();
						if (result.type === 'success') editingGoal = false;
					}}
			>
				<label class="flex flex-col gap-1 text-gray-600 dark:text-gray-300"
					>{m.dash_solo_goal_label()}
					<span class="flex gap-2">
						<input
							name="goal"
							type="number"
							min="1"
							max="1000"
							value={stats.goal ?? ''}
							class="min-h-[44px] w-24 rounded-lg border border-gray-300 bg-white px-2 dark:border-gray-700 dark:bg-gray-900"
						/>
						<button
							class="min-h-[44px] rounded-lg bg-indigo-600 px-4 font-medium text-[var(--color-on-accent,#fff)] hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600"
							>{m.common_save()}</button
						>
					</span>
				</label>
				<p class="text-gray-500 dark:text-gray-400">{m.dash_solo_goal_hint()}</p>
				{#if goalError}
					<p role="alert" class="text-red-600">{m.dash_solo_goal_error()}</p>
				{/if}
			</form>
		</details>
	</div>
</section>
