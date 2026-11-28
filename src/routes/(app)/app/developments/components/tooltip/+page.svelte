<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { tooltip } from '#lib/attachments/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Text } from '#lib/components/ui/inputs/index.js';

	// İpucu eki: {@attach tooltip({ text, position })}; üzerine gelince ve klavye odağında görünür
	const POSITIONS = ['top', 'bottom', 'left', 'right'] as const;
	let text = $state(t('dev_tooltip_default'));
	let position = $state<(typeof POSITIONS)[number]>('top');
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-2xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_tooltip_desc')}</p>
				<div class="slc-card flex flex-col gap-4 p-4">
					<label class="flex flex-col gap-1 text-sm">
						<span class="text-fg-muted">{t('dev_tooltip_text')}</span>
						<Text bind:value={text} />
					</label>
					<fieldset class="flex flex-wrap gap-2">
						<legend class="text-fg-muted mb-1 text-sm">{t('dev_tooltip_position')}</legend>
						{#each POSITIONS as p (p)}
							<button type="button" class="slc-btn-outline h-9" aria-pressed={position === p} class:bg-selected={position === p} onclick={() => (position = p)}>
								{t(`dev_pos_${p}`)}
							</button>
						{/each}
					</fieldset>
					<div class="bg-subtle flex h-48 items-center justify-center rounded-lg">
						<button type="button" class="slc-btn-soft" {@attach tooltip({ text, position })}>{t('dev_tooltip_target')}</button>
					</div>
				</div>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
