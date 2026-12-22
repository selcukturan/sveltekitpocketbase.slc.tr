<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { tooltip, type TooltipPosition } from '#lib/attachments/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Button, Text } from '#lib/components/ui/inputs/index.js';

	// Tooltip eki: {@attach tooltip({ text, position })}. Fareyle (gecikmeli) ve klavye odağında açılır, Esc kapatır;
	// üst katmanda olduğu için diyalog içinde de görünür.
	const POSITIONS: TooltipPosition[] = ['top-left', 'top', 'top-right', 'left', 'right', 'bottom-left', 'bottom', 'bottom-right'];
	let text = $state(t('dev_tooltip_default'));
	let position = $state<TooltipPosition>('top');
	let dialog = $state<HTMLDialogElement>();
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-2xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_tooltip_desc')}</p>
				<section aria-label={t('dev_tooltip_try')} class="slc-card flex flex-col gap-4 p-4">
					<label class="flex flex-col gap-1 text-sm">
						<span class="text-fg-muted">{t('dev_tooltip_text')}</span>
						<Text bind:value={text} />
					</label>
					<fieldset class="flex flex-wrap gap-2">
						<legend class="text-fg-muted mb-1 text-sm">{t('dev_tooltip_position')}</legend>
						{#each POSITIONS as p (p)}
							<button type="button" class={['slc-btn-outline h-9', position === p && 'bg-selected']} aria-pressed={position === p} onclick={() => (position = p)}>
								{t(`dev_pos_${p}`)}
							</button>
						{/each}
					</fieldset>
					<div class="bg-subtle flex h-48 items-center justify-center rounded-lg">
						<button type="button" class="slc-btn-soft" {@attach tooltip({ text, position })}>{t('dev_tooltip_target')}</button>
					</div>
					<p class="text-fg-muted text-xs">{t('dev_tooltip_keyboard')}</p>
				</section>

				<section aria-label={t('dev_tooltip_in_dialog')} class="slc-card flex flex-col gap-3 p-4">
					<div>
						<h2 class="font-semibold">{t('dev_tooltip_in_dialog')}</h2>
						<p class="text-fg-muted text-sm">{t('dev_tooltip_in_dialog_desc')}</p>
					</div>
					<div><Button variant="light" label={t('dev_tooltip_open_dialog')} onclick={() => dialog?.showModal()} /></div>
				</section>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>

<dialog bind:this={dialog} class="bg-overlay text-fg border-line backdrop:bg-backdrop/50 m-auto w-sm max-w-[calc(100%-2rem)] rounded-xl border p-6 shadow-2xl">
	<div class="flex flex-col gap-4">
		<p class="text-sm">{t('dev_tooltip_dialog_body')}</p>
		<div class="flex justify-end gap-2">
			<button type="button" class="slc-btn-soft" {@attach tooltip({ text: t('dev_tooltip_dialog_hint'), position: 'top' })}>{t('dev_tooltip_target')}</button>
			<Button variant="ghost" color="neutral" label={t('close')} onclick={() => dialog?.close()} />
		</div>
	</div>
</dialog>
