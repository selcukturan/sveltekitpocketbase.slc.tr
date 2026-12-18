<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import { Button } from '#lib/components/ui/inputs/index.js';
	import { Drawer, createHashDrawer } from '#lib/components/ui/drawer/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import { optionalSchema, requiredSchema } from './page.shared';
	import { saveOptional, saveRequired, getRelationIds } from './page.remote';
	import { SCENARIOS, MODES, CHANGE_DELAY } from './scenarios';
	import ScenarioForm from './ScenarioForm.svelte';

	// Drawer'daki formun girdileri farklı açılış durumlarında: gerekli/isteğe bağlı, boş/dolu, açılıştan sonra değişen veri.
	// Hash: #cmd=<senaryo>&id=<optional|required> (yenileme ve geri tuşu aynı drawer'ı açar). Form hiçbir yere yazmaz.
	const toaster = createToaster({ name: 'page-toaster' });
	const drawer = createHashDrawer();
	const save = formInput.createFormSave<never>({ drawer, onSuccess: toaster.success, onError: toaster.error });

	const scenario = $derived(SCENARIOS.find((item) => item.id === drawer.cmd));
	const mode = $derived(MODES.find((item) => item === drawer.id));

	// await en sonda (bkz. crud/simple)
	const ids = await getRelationIds();
</script>

<Toasts toasterName="page-toaster" />

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-3xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_dform_desc', { ms: CHANGE_DELAY })}</p>
				<div class="slc-card overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr class="border-line border-b text-left">
								<th class="px-4 py-2 font-medium">{t('dev_dform_scenario')}</th>
								{#each MODES as item (item)}
									<th class="px-4 py-2 font-medium">{t(`dev_dform_mode_${item}`)}</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each SCENARIOS as item (item.id)}
								<tr class="border-line border-b last:border-b-0">
									<td class="px-4 py-2">{t(item.label)}</td>
									{#each MODES as m (m)}
										<td class="px-4 py-2">
											<Button
												size="sm"
												variant="light"
												startIcon="panel_right_open"
												label={t('dev_dform_open')}
												aria-label={`${t(item.label)} · ${t(`dev_dform_mode_${m}`)}`}
												data-scenario={item.id}
												data-mode={m}
												onclick={() => drawer.show(item.id, m)}
											/>
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<p class="text-fg-muted text-xs">{t('dev_dform_note')}</p>
			</div>
		</Page.Main.Panel>
	</Page.Main>
	<Page.Drawer>
		<Drawer bind:this={drawer.ref} {@attach drawer.watch} onBeforeClose={drawer.beforeClose}>
			{#if scenario && mode}
				<!-- .for(): her senaryo ve şema kendi form örneğini alır; {#key} başka senaryoya geçince bileşeni baştan kurar -->
				{#key `${scenario.id}-${mode}`}
					<ScenarioForm
						{scenario}
						{mode}
						form={mode === 'required' ? saveRequired.for(scenario.id) : saveOptional.for(scenario.id)}
						schema={mode === 'required' ? requiredSchema : optionalSchema}
						{ids}
						{save}
						onIsChange={drawer.setChanged}
						close={drawer.close}
					/>
				{/key}
			{/if}
		</Drawer>
	</Page.Drawer>
</Page>
