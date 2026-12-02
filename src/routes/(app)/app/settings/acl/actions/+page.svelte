<script lang="ts">
	import { appName } from '#lib/app/settings.js';
	import { t } from '#lib/app/localization/index.js';
	import { Page, Head, DrawerFormContent } from '#lib/components/templates/index.js';
	import * as input from '#lib/components/ui/inputs/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { Drawer, createHashDrawer } from '#lib/components/ui/drawer/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import { can } from '#lib/app/acl/access.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';
	import { ACTIONS, actionCreateSchema, type ActionRow } from './page.shared';
	import { getActions, createAction, updateActionCells, deleteActions } from './page.remote';

	// İşlem düzenleme (yetki kolonları: erişim, görüntüleme…). Ad ve sıra hücrede düzenlenir; anahtar değişmez.
	// Kurallar sunucuda: erişim işlemi ve bir kaynakta kullanılan işlem silinemez.
	const toaster = createToaster({ name: 'actions-toaster', position: 'bottom-center' });
	const list = dt.createList(getActions, ACTIONS.listParamsSchema);
	const drawer = createHashDrawer({ noIdCommands: ['create'] });

	let table = $state<ReturnType<typeof dt.DataTable<ActionRow>>>();

	const save = formInput.createFormSave({ list, drawer, onSuccess: toaster.success, onError: toaster.error });
	const cellEdit = dt.createCellEdit({ list, table: ACTIONS, save: updateActionCells, onError: toaster.error });
	const rowDelete = dt.createRowDelete({ list, table: () => table, remove: deleteActions, onSuccess: toaster.success, onError: toaster.error });
	const columns = ACTIONS.columnsFor<ActionRow>({ prepend: [{ field: '_actions', type: 'actions', label: 'dt_actions' }] });

	// await en sonda: await'ten sonraki kod bileşen bağlamında çalışmaz (getContext: createToaster… hata verir)
	await getMyAccess(); // ilk yükleme; tazelemeler senkron (bkz. app-layout)
	const access = $derived(getMyAccess().current?.access ?? {});
	const allow = $derived({
		create: can(access, 'settings.acl.actions', 'create'),
		update: can(access, 'settings.acl.actions', 'update'),
		delete: can(access, 'settings.acl.actions', 'delete')
	});
</script>

{#snippet closeButton()}
	<input.Button icon="close" iconOnly label={t('close')} class="rounded-full!" variant="ghost" color="neutral" onclick={drawer.close} />
{/snippet}

<Head>
	<title>{t('acl_actions_title')} - {appName()}</title>
</Head>

<Toasts toasterName="actions-toaster" />

<Page>
	<Page.Header>
		<h1 class="text-lg font-semibold">{t('acl_actions_title')}</h1>
		<div class="ml-auto flex gap-2">
			{#if allow.create}
				<input.Button variant="filled" color="accent" label={t('acl_action_create')} onclick={() => drawer.show('create')} />
			{/if}
		</div>
	</Page.Header>
	<Page.Main>
		<div class="flex h-full min-h-0 flex-col gap-3 p-3">
			<p class="text-fg-muted px-1 text-sm">{t('acl_actions_hint')}</p>
			<div class="border-line flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border" data-testid="acl-actions">
				<dt.DataTable
					bind:this={table}
					{list}
					{columns}
					{...allow.update ? cellEdit : {}}
					onKeyDown={allow.delete ? rowDelete.onKeyDown : undefined}
					onError={(error) => toaster.error(error)}
					persist="acl-actions"
				>
					{#snippet actions(row)}
						{#if allow.delete}
							<dt.ActionButton label={t('delete')} icon="delete" class="text-danger-text!" onclick={() => rowDelete.remove([row.id])} />
						{/if}
					{/snippet}
				</dt.DataTable>
			</div>
		</div>
	</Page.Main>
	<Page.Drawer>
		<Drawer bind:this={drawer.ref} {@attach drawer.watch} onBeforeClose={drawer.beforeClose}>
			{#if drawer.cmd === 'create' && allow.create}
				{@const form = createAction.for('create')}
				<DrawerFormContent>
					<DrawerFormContent.Header label={t('acl_action_create')}>{@render closeButton()}</DrawerFormContent.Header>
					<DrawerFormContent.Content boundary>
						<DrawerFormContent.Content.Form schema={actionCreateSchema} {form} onIsChange={drawer.setChanged} {...form.preflight(actionCreateSchema).enhance(save)}>
							{#snippet inputs()}
								<formInput.Text label={t('acl_res_key')} field={form.fields.key} />
								<formInput.Text label={t('acl_res_label')} field={form.fields.label} />
								<formInput.Number label={t('acl_res_sort')} field={form.fields.sort} />
							{/snippet}
							{#snippet buttons({ isChanged } = {})}
								<formInput.Button variant="ghost" color="neutral" label={t('close')} onclick={drawer.close} />
								<formInput.ButtonGroup>
									<formInput.Button type="reset" variant="ghost" color="neutral" label={t('form_reset')} disabled={!isChanged} />
									<formInput.Button type="submit" label={t('create')} disabled={Boolean(form.pending)} />
								</formInput.ButtonGroup>
							{/snippet}
						</DrawerFormContent.Content.Form>
					</DrawerFormContent.Content>
				</DrawerFormContent>
			{/if}
		</Drawer>
	</Page.Drawer>
</Page>
