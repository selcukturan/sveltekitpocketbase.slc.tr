<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '#lib/app/localization/index.js';

	// Bir girdi bileşeninin demosu: solda bileşen, sağda bağlı durum (değer, önceki değer, initial, değişim sayısı),
	// isteğe bağlı aynı değere bağlı yerel girdi (extra) ve eylem düğmeleri. Bölge adı testlerde kullanılır.
	type Action = { label: string; onclick: () => void; primary?: boolean };
	type Props = {
		name: string;
		variant?: string;
		value: unknown;
		track: { before: unknown; initial: boolean; count: number };
		files?: File[];
		actions: Action[];
		extra?: Snippet;
		children: Snippet;
	};

	let { name, variant, value, track, files, actions, extra, children }: Props = $props();
	const label = $derived(variant ? `${name} (${variant})` : name);
</script>

{#snippet code(v: unknown)}
	<code class="border-line text-fg bg-card rounded border px-1.5 py-0.5 break-all">{JSON.stringify(v)}</code>
{/snippet}

<section aria-label={label} class="border-line flex flex-col gap-4 border-b pb-8 last:border-b-0">
	<h2 class="text-lg font-semibold">
		<span class="text-accent-text">{name}.svelte</span>
		{#if variant}<span class="text-fg-muted">({variant})</span>{/if}
	</h2>
	<div class="grid grid-cols-1 items-start gap-6 md:grid-cols-2">
		<div class="flex flex-col gap-2">
			<span class="text-fg-muted text-sm font-medium">{t('dev_inputs_component')}</span>
			{@render children()}
		</div>

		<div class="border-line bg-subtle flex flex-col gap-3 rounded-xl border p-4 text-xs">
			<h3 class="text-fg-muted text-[11px] font-bold tracking-wider uppercase">{t('dev_inputs_state')}</h3>
			<dl class="text-fg-muted grid gap-2">
				<div>
					<dt class="mb-1 font-semibold">{t('dev_inputs_value')}</dt>
					<dd>{@render code(value)}</dd>
				</div>
				<div>
					<dt class="mb-1 font-semibold">{t('dev_inputs_before')}</dt>
					<dd>{@render code(track.before ?? '')}</dd>
				</div>
				<div class="flex gap-1">
					<dt class="font-semibold">{t('dev_inputs_initial')}:</dt>
					<dd class="text-fg font-bold">{track.initial}</dd>
				</div>
				<div class="flex gap-1">
					<dt class="font-semibold">{t('dev_inputs_count')}:</dt>
					<dd class="text-fg font-bold">{track.count}</dd>
				</div>
				{#if files}
					<div>
						<dt class="mb-1 font-semibold">{t('dev_inputs_files')}</dt>
						<dd>
							{#if files.length}
								<ul class="border-line text-fg bg-card list-inside list-disc space-y-1 rounded border p-2">
									{#each files as file, i (i)}<li>{file.name} ({(file.size / 1024).toFixed(1)} KB)</li>{/each}
								</ul>
							{:else}
								<span class="text-fg-subtle italic">{t('dev_inputs_no_files')}</span>
							{/if}
						</dd>
					</div>
				{/if}
			</dl>
			{#if extra}
				<div class="border-line flex flex-col gap-1 border-t pt-3">
					<span class="font-semibold">{t('dev_inputs_native')}</span>
					{@render extra()}
				</div>
			{/if}
			<div class="border-line flex flex-wrap gap-2 border-t pt-3">
				{#each actions as action (action.label)}
					<button
						type="button"
						class="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors {action.primary
							? 'bg-accent-soft text-accent-text hover:bg-accent-soft-hover'
							: 'bg-hover text-fg-muted hover:bg-active'}"
						onclick={action.onclick}
					>
						{action.label}
					</button>
				{/each}
			</div>
		</div>
	</div>
</section>
