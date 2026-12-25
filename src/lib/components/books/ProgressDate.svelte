<script lang="ts">
	import { onMount } from 'svelte';
	import * as m from '$lib/paraglide/messages';

	let field: HTMLInputElement;
	let zone = $state('');

	function localDay(offset = 0) {
		const now = new Date();
		return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset))
			.toISOString()
			.slice(0, 10);
	}

	function refresh() {
		const today = localDay();
		const followToday = field.value === field.defaultValue;
		field.max = today;
		field.defaultValue = today;
		if (followToday) field.value = today;
	}

	onMount(() => {
		zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		refresh();
		window.addEventListener('focus', refresh);
		return () => window.removeEventListener('focus', refresh);
	});
</script>

<div class="flex flex-wrap items-end gap-1">
	<input type="hidden" name="time_zone" value={zone} />
	<label class="flex flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
		{m.progress_date()}
		<input
			bind:this={field}
			type="date"
			name="read_date"
			class="min-h-[36px] rounded border border-gray-300 px-2 py-1 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
		/>
	</label>
	<button
		type="button"
		class="min-h-9 rounded px-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950"
		onclick={() => {
			refresh();
			field.value = localDay(-1);
		}}>{m.feed_day_yesterday()}</button
	>
</div>
