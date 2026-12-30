<script lang="ts">
	import { applyAction, enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { Check, Plus, X } from 'svelte-lucide';
	import type { ReadingPlace } from '$lib/types';
	import { getLocale } from '$lib/paraglide/runtime';
	import { href } from '$lib/utils/navigation';
	import * as m from '$lib/paraglide/messages';
	import Button from '$lib/components/ui/Button.svelte';

	interface Props {
		userBookId: string;
		title: string;
		currentPage: number | null;
		currentPercent: number | null;
		totalPages: number | null;
		readingPlaces: ReadingPlace[];
	}

	let { userBookId, title, currentPage, currentPercent, totalPages, readingPlaces }: Props =
		$props();

	const uid = $props.id();
	let dialog: HTMLDialogElement;
	let valueInput: HTMLInputElement;
	let unit = $state<'page' | 'percent'>('page');
	let value = $state('');
	let day = $state<'today' | 'yesterday' | 'other'>('today');
	let otherDate = $state('');
	let maxDate = $state('');
	let placeId = $state('');
	let saving = $state(false);
	let saved = $state(false);
	let error = $state('');

	// Percent-only updates leave the stored page behind, so prefer the page implied by the percentage.
	const position = $derived(
		unit === 'percent'
			? currentPercent === null
				? null
				: Math.round(currentPercent * 10) / 10
			: totalPages && currentPercent !== null
				? Math.round((currentPercent * totalPages) / 100)
				: currentPage
	);
	const positionLabel = $derived(
		position?.toLocaleString(getLocale(), { useGrouping: false }) ?? ''
	);
	// German keyboards offer a decimal comma.
	const amount = $derived(value.trim().replace(',', '.'));
	const tooHigh = $derived(
		unit === 'page' && !!totalPages && /^\d+$/.test(amount) && Number(amount) > totalPages
	);
	const valid = $derived(
		!tooHigh &&
			(unit === 'page'
				? /^\d+$/.test(amount)
				: /^\d+(\.\d+)?$/.test(amount) && Number(amount) <= 100) &&
			(day !== 'other' || !!otherDate)
	);
	const unitKey = $derived(`progress-unit:${userBookId}`);

	function localDay(offset = 0) {
		const now = new Date();
		return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset))
			.toISOString()
			.slice(0, 10);
	}

	function storedUnit() {
		try {
			return localStorage.getItem(unitKey);
		} catch {
			return null;
		}
	}

	function open() {
		const remembered = storedUnit();
		unit =
			remembered === 'page' || remembered === 'percent'
				? remembered
				: currentPage === null && currentPercent !== null
					? 'percent'
					: 'page';
		value = '';
		day = 'today';
		otherDate = '';
		maxDate = localDay();
		placeId = '';
		error = '';
		saved = false;
		dialog.showModal();
		// iOS only opens the keyboard when focus happens inside the tap handler.
		valueInput.focus();
	}

	function setUnit(next: 'page' | 'percent') {
		if (unit !== next) value = '';
		unit = next;
		valueInput.focus();
	}

	const segment = (active: boolean) =>
		`min-h-[44px] flex-1 rounded-md px-3 text-sm font-medium ${
			active
				? 'bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white'
				: 'text-gray-600 dark:text-gray-300'
		}`;
</script>

<div class="flex items-center gap-3">
	<Button type="button" variant="secondary" class="flex-1 sm:flex-none" onclick={open}>
		<Plus size="16" class="mr-1.5" />{m.progress_log()}
	</Button>
	<span role="status" class="text-sm text-green-700 dark:text-green-400">
		{#if saved}<span class="inline-flex items-center gap-1"
				><Check size="16" />{m.progress_saved()}</span
			>{/if}
	</span>
</div>

<!-- Anchored to the top on phones so the on-screen keyboard never covers the save button. -->
<dialog
	bind:this={dialog}
	aria-labelledby="{uid}-title"
	class="mx-auto mt-3 max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-4 text-gray-900 shadow-xl backdrop:bg-black/50 sm:mt-24 dark:bg-gray-900 dark:text-white"
	onclick={(event) => {
		if (event.target === dialog) dialog.close();
	}}
>
	<form
		method="POST"
		action="{href('/reading')}?/logProgress"
		class="space-y-3"
		use:enhance={({ formData, cancel }) => {
			if (!valid || saving) return cancel();
			saving = true;
			error = '';
			formData.set(unit, amount);
			formData.set(
				'read_date',
				day === 'other' ? otherDate : localDay(day === 'yesterday' ? -1 : 0)
			);
			formData.set('time_zone', Intl.DateTimeFormat().resolvedOptions().timeZone);
			return async ({ result }) => {
				if (result.type === 'success') {
					try {
						localStorage.setItem(unitKey, unit);
					} catch {
						// Remembering the unit is optional.
					}
					dialog.close();
					saved = true;
					saving = false;
					await invalidateAll();
					return;
				}
				saving = false;
				if (result.type === 'redirect') await applyAction(result);
				// Stay in the dialog so a dropped connection does not lose the input.
				else
					error = (result.type === 'failure' && (result.data?.error as string)) || m.common_error();
			};
		}}
	>
		<input type="hidden" name="user_book_id" value={userBookId} />
		<div class="flex items-center gap-2">
			<h2 id="{uid}-title" class="min-w-0 flex-1 truncate font-semibold">{title}</h2>
			<button
				type="button"
				aria-label={m.common_cancel()}
				class="-my-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-gray-500 dark:text-gray-400"
				onclick={() => dialog.close()}><X size="20" /></button
			>
		</div>

		<div class="flex gap-2">
			<input
				bind:this={valueInput}
				bind:value
				type="text"
				inputmode={unit === 'page' ? 'numeric' : 'decimal'}
				enterkeyhint="done"
				autocomplete="off"
				aria-label={unit === 'page' ? m.progress_current_page() : m.progress_percent()}
				aria-describedby="{uid}-position"
				placeholder={positionLabel}
				class="h-[52px] w-0 min-w-0 flex-1 rounded-lg border border-gray-300 px-3 text-2xl font-semibold tabular-nums placeholder:text-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:placeholder:text-gray-600"
			/>
			<div class="flex w-40 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
				<button
					type="button"
					aria-pressed={unit === 'page'}
					class={segment(unit === 'page')}
					onclick={() => setUnit('page')}>{m.progress_unit_page()}</button
				>
				<button
					type="button"
					aria-label={m.progress_percent()}
					aria-pressed={unit === 'percent'}
					class={segment(unit === 'percent')}
					onclick={() => setUnit('percent')}>%</button
				>
			</div>
		</div>
		<p id="{uid}-position" class="text-xs text-gray-500 dark:text-gray-400">
			{#if tooHigh}<span role="alert" class="text-red-600 dark:text-red-400"
					>{m.progress_page_too_high({ total: totalPages ?? 0 })}</span
				>{:else if position !== null}{m.progress_so_far({
					position:
						unit === 'percent'
							? `${positionLabel} %`
							: `${positionLabel}${totalPages ? ` / ${totalPages}` : ''}`
				})}{:else}{m.progress_required()}{/if}
		</p>

		<div
			role="group"
			aria-label={m.progress_date()}
			class="flex rounded-lg bg-gray-100 p-1 dark:bg-gray-800"
		>
			<button
				type="button"
				aria-pressed={day === 'today'}
				class={segment(day === 'today')}
				onclick={() => (day = 'today')}>{m.feed_day_today()}</button
			>
			<button
				type="button"
				aria-pressed={day === 'yesterday'}
				class={segment(day === 'yesterday')}
				onclick={() => (day = 'yesterday')}>{m.feed_day_yesterday()}</button
			>
			<button
				type="button"
				aria-pressed={day === 'other'}
				class={segment(day === 'other')}
				onclick={() => (day = 'other')}>{m.progress_other_date()}</button
			>
		</div>
		{#if day === 'other'}
			<input
				type="date"
				bind:value={otherDate}
				max={maxDate}
				aria-label={m.progress_date()}
				class="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-base dark:border-gray-600 dark:bg-gray-800"
			/>
		{/if}

		{#if readingPlaces.length > 0}
			<select
				name="reading_place_id"
				bind:value={placeId}
				aria-label={m.progress_reading_place()}
				class="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-base dark:border-gray-600 dark:bg-gray-800"
			>
				<option value="">{m.progress_reading_place()}</option>
				{#each readingPlaces as place (place.id)}
					<option value={place.id}>{place.name}</option>
				{/each}
			</select>
		{/if}

		{#if error}<p role="alert" class="text-sm text-red-600 dark:text-red-400">{error}</p>{/if}
		<Button type="submit" size="lg" class="w-full" disabled={!valid || saving}>
			{m.common_save()}
		</Button>

		<details class="text-sm">
			<summary class="flex min-h-[44px] items-center text-gray-600 dark:text-gray-300"
				><Plus size="16" class="mr-1.5" />{m.progress_note()}</summary
			>
			<input
				name="note"
				type="text"
				aria-label={m.progress_note()}
				class="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-base dark:border-gray-600 dark:bg-gray-800"
			/>
		</details>
	</form>
</dialog>
