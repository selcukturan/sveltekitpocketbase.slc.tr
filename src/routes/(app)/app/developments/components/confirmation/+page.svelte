<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { confirm } from '#lib/components/ui/confirm/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Button } from '#lib/components/ui/inputs/index.js';

	// confirm(): native <dialog>; cevap Promise ile döner (Evet → true, Hayır/Esc → false)
	let answer = $state<'none' | 'waiting' | 'yes' | 'no'>('none');

	async function ask(danger: boolean) {
		answer = 'waiting';
		const ok = await confirm(danger ? { message: t('dev_confirm_danger_message'), yes: t('delete'), danger: true } : { message: t('dev_confirm_message') });
		answer = ok ? 'yes' : 'no';
	}
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-2xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_confirm_desc')}</p>
				<div class="slc-card flex flex-col gap-4 p-4">
					<div class="flex flex-wrap gap-2">
						<Button variant="filled" label={t('dev_confirm_normal')} onclick={() => ask(false)} />
						<Button variant="light" color="danger" label={t('dev_confirm_danger')} onclick={() => ask(true)} />
					</div>
					<p class="text-sm" role="status">{t('dev_confirm_answer', { answer: t(`dev_confirm_${answer}`) })}</p>
				</div>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
