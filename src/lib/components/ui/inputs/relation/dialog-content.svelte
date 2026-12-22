<script lang="ts" generics="Tmultiple extends boolean = false">
	import { t } from '#lib/app/localization/index.js';
	import { inputClasses } from '../common.js';
	import { Button } from '#lib/components/ui/inputs/index.js';
	import { getRelationList } from '#lib/remotes/relations.remote.js';
	import { untrack } from 'svelte';
	import type { RelationValueTypeChoice, RelationDialogContentPropsType } from '../type.js';
	import { getRelationInputsContext } from './context.svelte.js';
	import LoadingSvg from './loading-svg.svelte';

	let { multiple = false as Tmultiple, yes, no, hide }: RelationDialogContentPropsType<Tmultiple> = $props();

	const context = getRelationInputsContext<Tmultiple>();
	const uid = $props.id();
	const searchId = `slc-relation-search-${uid}`;

	function handleToggle(item: Record<string, string>) {
		const isSelected = Array.isArray(context.pickerValue) ? context.pickerValue.includes(item.id) : context.pickerValue === item.id;

		context.itemDetailCache.set(item.id, item);

		if (Array.isArray(context.pickerValue)) {
			const newSelection = isSelected ? context.pickerValue.filter((id) => id !== item.id) : [...context.pickerValue, item.id];
			context.pickerValue = newSelection as RelationValueTypeChoice<Tmultiple>;
		} else {
			const newSelection = isSelected ? '' : item.id;
			context.pickerValue = newSelection as RelationValueTypeChoice<Tmultiple>;
		}
	}

	function removePickerSelectedItem(idToRemove: string) {
		if (multiple && Array.isArray(context.pickerValue)) {
			context.pickerValue = context.pickerValue.filter((id) => id !== idToRemove) as RelationValueTypeChoice<Tmultiple>;
		} else if (!multiple && context.pickerValue === idToRemove) {
			context.pickerValue = '' as RelationValueTypeChoice<Tmultiple>;
		}
	}

	let relationListPromise = $derived(getRelationList(context.pickerParams));
	let isLoading = $derived(relationListPromise.loading);
	let currentData = $state<typeof relationListPromise.current>();
	let items = $derived(currentData?.items ?? []);
	const watchCurrentChanged = () => {
		const query = relationListPromise;
		const current = query?.current;

		return untrack(() => {
			if (query && query.ready && current) {
				currentData = current;
			}
		});
	};
</script>

<div class="flex flex-col gap-1" {@attach watchCurrentChanged}>
	<!-- search record -->
	<div class="px-3 pt-3">
		<label for={searchId} class="block pb-1 text-xs font-semibold tracking-wider">{t('relation_search_label')}</label>
		<input
			id={searchId}
			value={context.pickerParams.search}
			type="text"
			placeholder={t('relation_search_placeholder')}
			class="{inputClasses.base} {inputClasses.variants.default} {inputClasses.sizes.md} border-line-strong! bg-subtle!"
			onkeydown={(e) => {
				if (e.key === 'Enter' && !isLoading) {
					e.preventDefault();
					const target = e.target as HTMLInputElement;
					context.pickerParams = { ...context.pickerParams, search: target.value, timestamp: new Date().getTime() };
				}
			}}
		/>
	</div>
	<!-- all records -->
	<div class="px-3">
		<p class="pb-1 text-xs font-semibold tracking-wider">{t('relation_all_records')}</p>
		<div class="bg-subtle border-line-strong relative flex h-48 flex-col overflow-y-auto rounded-md border">
			{#if isLoading}
				<div class="bg-overlay/50 absolute inset-0 flex items-center justify-center">
					<div class="flex items-center gap-2">
						<LoadingSvg />
						<span>{t('please_wait')}</span>
					</div>
				</div>
			{/if}
			{#if items.length > 0}
				{#each items as item, idx (idx)}
					{#if typeof item.id === 'string'}
						{const isMultiple = $derived(Array.isArray(context.pickerValue))}
						{const isRadio = $derived(!isMultiple)}
						{const isSelected = $derived(isMultiple ? context.pickerValue.includes(item.id) : context.pickerValue === item.id)}
						<div class="border-b-line-strong hover:bg-hover active:bg-hover touch-manipulation border-b">
							<button
								type="button"
								aria-checked={isSelected}
								role={isRadio ? 'radio' : 'checkbox'}
								onclick={() => handleToggle(item)}
								class="flex w-full cursor-pointer touch-manipulation items-center gap-2 rounded-lg px-2.5 py-1.5 -outline-offset-5 select-none"
							>
								<span
									class="text-success-fg border-fg-subtle flex h-3.5 w-3.5 shrink-0 items-center justify-center border p-px {isRadio
										? 'rounded-full'
										: 'rounded-sm'} {isSelected ? 'bg-success! border-success!' : ''}"
								>
									{#if isSelected}
										<svg
											xmlns="http://www.w3.org/2000/svg"
											class="h-full w-full"
											viewBox="0 0 24 24"
											fill="none"
											stroke="currentColor"
											stroke-width="3"
											stroke-linecap="round"
											stroke-linejoin="round"
										>
											<path d="M20 6 9 17l-5-5" />
										</svg>
									{/if}
								</span>

								<span>{item.label}</span>
							</button>
						</div>
					{/if}
				{/each}
			{:else if !isLoading}
				<div class="bg-overlay/50 absolute inset-0 flex items-center justify-center">
					<div class="flex items-center gap-2">
						<span>{t('relation_no_records')}</span>
					</div>
				</div>
			{/if}
		</div>
	</div>

	<!-- selected records -->
	{#if true}
		{const listItems = $derived((Array.isArray(context.pickerValue) ? [...context.pickerValue].reverse() : context.pickerValue ? [context.pickerValue] : []) as string[])}
		{const isEmpty = $derived(listItems.length === 0)}

		<div class="px-3">
			<p class="pb-1 text-xs font-semibold tracking-wider">{t('relation_selected_records', { count: listItems.length })}</p>
			<div tabindex="-1" class="bg-subtle border-line-strong flex items-center gap-2 overflow-x-auto overflow-y-hidden rounded-md border p-2.5">
				{#if !isEmpty}
					{#each listItems as item, i (i)}
						{const label = $derived(context.itemDetailCache.get(item)?.label ?? item)}
						<div
							class="bg-success-soft border-success-line text-success-text inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-px text-xs whitespace-nowrap select-none"
						>
							<span>{label}</span>
							<button
								type="button"
								tabindex="-1"
								aria-label={t('remove_item_aria', { name: label })}
								onclick={() => removePickerSelectedItem(item)}
								class="text-success-text hover:text-success-text ml-1 cursor-pointer font-bold"
							>
								✕
							</button>
						</div>
					{/each}
				{:else}
					<p class="text-fg-subtle border border-transparent py-px text-xs font-bold whitespace-nowrap">{t('relation_no_selection')}</p>
				{/if}
			</div>
		</div>
	{/if}

	<div class="bg-subtle inset-shadow-line mt-2 flex items-center justify-between border-t p-3 inset-shadow-sm">
		<Button label={no ?? t('cancel')} onclick={() => hide(false)} variant="ghost" color="neutral" />

		<Button label={yes ?? t('relation_save')} variant="filled" color="neutral" onclick={() => hide(true)} />
	</div>
</div>
