<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	let {
		activity,
		year,
		today
	}: {
		activity: { day: string; pages: number; titles: string[] }[];
		year: number | null;
		today: string;
	} = $props();
	const locale = getLocale();
	const years = $derived([...new Set(activity.map((a) => a.day.slice(0, 4)))].reverse());
	let choice = $state('');
	const shown = $derived(String(year ?? (years.includes(choice) ? choice : years[0])));
	const byDay = $derived(new Map(activity.map((a) => [a.day, a])));
	const cells = $derived.by(() => {
		const start = Date.parse(shown + '-01-01');
		const offset = (new Date(start).getUTCDay() + 6) % 7;
		const end = Date.parse(Number(shown) + 1 + '-01-01');
		return Array.from({ length: (end - start) / 86400000 + offset }, (_, i) => {
			const date = new Date(start + (i - offset) * 86400000);
			const day = date.toISOString().slice(0, 10);
			const log = byDay.get(day);
			return {
				day,
				month:
					date.getUTCDate() === 1
						? date.toLocaleDateString(locale, { month: 'short', timeZone: 'UTC' })
						: '',
				hidden: i < offset || day > today,
				level: !log ? 0 : log.pages >= 100 ? 4 : log.pages >= 50 ? 3 : log.pages >= 20 ? 2 : 1,
				detail: [
					date.toLocaleDateString(locale, { dateStyle: 'medium', timeZone: 'UTC' }),
					m.stats_pages({ n: log?.pages ?? 0 }),
					...(log?.titles ?? [])
				].join(' · ')
			};
		});
	});
	let detail = $state('');
</script>

<div class="flex flex-wrap items-center justify-between gap-2">
	<h2 class="text-lg font-semibold">{m.stats_activity()}</h2>
	{#if !year}<select
			class="rounded-lg border-gray-300 bg-transparent py-1 text-sm dark:border-gray-700 dark:bg-gray-900"
			aria-label={m.stats_calendar()}
			value={shown}
			onchange={(e) => {
				choice = e.currentTarget.value;
				detail = '';
			}}
			>{#each years as y (y)}<option>{y}</option>{/each}</select
		>{/if}
	<div class="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
		{m.stats_less()}{#each [0, 1, 2, 3, 4] as n (n)}<span class="size-3 rounded-sm" data-level={n}
			></span>{/each}{m.stats_more()}
	</div>
</div>
<div class="overflow-x-auto py-3">
	<div class="grid min-w-[640px] grid-flow-col grid-rows-[20px_repeat(7,1fr)] gap-[3px]">
		{#each cells as cell, i (cell.day)}
			{#if i % 7 === 0}<div class="w-0 text-xs text-gray-500 dark:text-gray-400">
					{cells.slice(i, i + 7).find((c) => c.month)?.month ?? ''}
				</div>{/if}
			<button
				class="aspect-square rounded-[3px] hover:ring-2 hover:ring-indigo-400 disabled:invisible"
				disabled={cell.hidden}
				data-level={cell.level}
				aria-label={cell.detail}
				tabindex={cell.level ? 0 : -1}
				onfocus={() => (detail = cell.detail)}
				onmouseenter={() => (detail = cell.detail)}
				onclick={() => (detail = cell.detail)}
			></button>
		{/each}
	</div>
</div>
<p class="min-h-5 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
	{detail || m.stats_note()}
</p>

<style>
	[data-level='0'] {
		background: color-mix(in srgb, currentColor 8%, transparent);
	}
	[data-level='1'] {
		background: #c7d2fe;
	}
	[data-level='2'] {
		background: #939afa;
	}
	[data-level='3'] {
		background: #6366f1;
	}
	[data-level='4'] {
		background: #4338ca;
	}
</style>
