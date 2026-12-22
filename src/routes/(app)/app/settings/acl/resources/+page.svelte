<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page, TabTitle, DrawerFormContent } from '#lib/components/templates/index.js';
	import * as input from '#lib/components/ui/inputs/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { Spinner } from '#lib/components/base/spinner/index.js';
	import { Drawer, createHashDrawer } from '#lib/components/ui/drawer/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import { Icon, type IconKey } from '#lib/components/icons/index.js';
	import { can } from '#lib/app/acl/access.js';
	import { menuTitle } from '#lib/app/menu/menu.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';
	import { RESOURCES, KINDS, ICONS, resourceCreateSchema, resourceUpdateSchema, type ResourceRow } from './page.shared';
	import { getResources, getActionOptions, createResource, updateResource, updateResourceCells, deleteResources } from './page.remote';

	// Kaynak (menü) düzenleme. Ağaç sırası; hücrede ad, ikon, adres, eşleşme, sıra, aktif, gizli düzenlenir; anahtar ve tür
	// oluşturulduktan sonra değişmez; üst kaynak ve işlemler drawer formundan. İşlemlerin kendisi ayrı sayfada (acl/actions).
	// Kurallar sunucuda (page.shared.ts → checkResource): adres gerçek bir sayfa olmalı, sayfanın erişim işlemi olmalı…
	const toaster = createToaster({ name: 'resources-toaster' });
	const resourceList = dt.createList(getResources, RESOURCES.listParamsSchema);
	const actionQuery = getActionOptions();
	const drawer = createHashDrawer({ noIdCommands: ['create'] });

	let resourceTable = $state<ReturnType<typeof dt.DataTable<ResourceRow>>>();

	const saveResource = formInput.createFormSave({ list: resourceList, drawer, onSuccess: toaster.success, onError: toaster.error });
	const resourceCellEdit = dt.createCellEdit({ list: resourceList, table: RESOURCES, save: updateResourceCells, onError: toaster.error });
	const resourceDelete = dt.createRowDelete({ list: resourceList, table: () => resourceTable, remove: deleteResources, toaster });

	// Seçenekler (formlar): üst kaynak yalnızca modül ya da grup; işlemler veritabanından
	const resourceRows = $derived(resourceList.query?.current ?? []);
	const parentOptions = $derived(
		resourceRows
			.filter((r) => r.kind === 'module' || r.kind === 'group')
			.map((r) => ({ value: r.id, label: `${'— '.repeat(r.depth)}${menuTitle({ id: r.key, title: r.label })}` }))
	);
	const actionOptions = $derived((actionQuery.current ?? []).map((a) => ({ value: a.id, label: t(`acl.action.${a.key}`, undefined, a.label) })));
	const accessId = $derived((actionQuery.current ?? []).find((a) => a.key === 'access')?.id);
	const kindOptions = KINDS.map((kind) => ({ value: kind, label: t(`acl_kind_${kind}`) }));
	const iconOptions = ICONS.map((icon) => ({ value: icon, label: icon }));

	const resourceColumns = RESOURCES.columnsFor<ResourceRow>({
		prepend: [{ field: '_actions', type: 'actions', label: 'dt_actions' }],
		// Adres yalnızca sayfa ve modülde, eşleşme yalnızca adresi olanda (sunucu da denetler)
		override: {
			href: { editable: (row) => row.kind === 'page' || row.kind === 'module' },
			match: { editable: (row) => row.href !== '' }
		}
	});

	// await en sonda: await'ten sonraki kod bileşen bağlamında çalışmaz (getContext: createToaster… hata verir)
	await getMyAccess(); // ilk yükleme; tazelemeler senkron (bkz. app-layout)
	const access = $derived(getMyAccess().current?.access ?? {});
	const allow = $derived({
		create: can(access, 'settings.acl.resources', 'create'),
		update: can(access, 'settings.acl.resources', 'update'),
		delete: can(access, 'settings.acl.resources', 'delete')
	});
</script>

{#snippet resourceInputs(fields: typeof createResource.fields | typeof updateResource.fields, data: Partial<ResourceRow>)}
	<formInput.Text label={t('acl_res_label')} field={fields.label} value={data.label} />
	<formInput.Select label={t('acl_res_parent')} field={fields.parent} value={data.parent ?? ''} options={parentOptions} />
	<formInput.Select label={t('acl_res_icon')} field={fields.icon} value={data.icon ?? ''} options={iconOptions} />
	<formInput.Text label={t('acl_res_href')} field={fields.href} value={data.href} />
	<formInput.Select label={t('acl_res_match')} field={fields.match} value={data.match || 'exact'} />
	<formInput.Number label={t('acl_res_sort')} field={fields.sort} value={data.sort} />
	<formInput.Select label={t('acl_res_actions')} field={fields.actions} value={data.actionIds ?? []} options={actionOptions} />
	<formInput.Bool label={t('acl_res_active')} text={t('acl_res_active')} field={fields.active} value={data.active ?? true} />
	<formInput.Bool label={t('acl_res_hidden')} text={t('acl_res_hidden_text')} field={fields.hidden} value={data.hidden ?? false} />
{/snippet}

{#snippet closeButton()}
	<input.Button icon="close" iconOnly label={t('close')} class="rounded-full!" variant="ghost" color="neutral" onclick={drawer.close} />
{/snippet}

{#snippet formButtons(pending: boolean, isChanged: boolean | undefined, create: boolean)}
	<formInput.Button variant="ghost" color="neutral" label={t('close')} onclick={drawer.close} />
	<formInput.ButtonGroup>
		<formInput.Button type="reset" variant="ghost" color="neutral" label={t('form_reset')} disabled={!isChanged} />
		<formInput.Button type="submit" label={create ? t('create') : t('update')} disabled={pending || (!create && !isChanged)} />
	</formInput.ButtonGroup>
{/snippet}

<TabTitle title={t('acl_resources_title')} />

<Toasts toasterName="resources-toaster" />

<Page>
	<Page.Header>
		<h1 class="text-lg font-semibold">{t('acl_resources_title')}</h1>
		<div class="ml-auto flex gap-2">
			<Page.Header.Links />
			{#if allow.create}
				<input.Button variant="filled" color="accent" label={t('acl_resource_create')} onclick={() => drawer.show('create')} />
			{/if}
		</div>
	</Page.Header>
	<Page.Main>
		<div class="flex h-full min-h-0 flex-col gap-3 p-3">
			<p class="text-fg-muted px-1 text-sm">{t('acl_resources_hint')}</p>
			<div class="border-line flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border" data-testid="acl-resources">
				<dt.DataTable
					bind:this={resourceTable}
					list={resourceList}
					columns={resourceColumns}
					{...allow.update ? resourceCellEdit : {}}
					onKeyDown={allow.delete ? resourceDelete.onKeyDown : undefined}
					onRowActivate={(row) => allow.update && drawer.show('update', row.id)}
					onError={(error) => toaster.error(error)}
					persist="acl-resources"
					freezeLeft={2}
					rowClass={(row) => (row.active ? undefined : 'opacity-50')}
				>
					{#snippet dataRow(dr)}
						<dt.DataRow {dr}>
							{#snippet dataCell(dc)}
								{#if dc.col.data.type === 'actions'}
									<dt.DataCell {dr} {dc}>
										<div class="flex h-full w-full items-center justify-center gap-1">
											{#if allow.update}<dt.ActionButton label={t('update')} icon="update" onclick={() => drawer.show('update', dr.row.id)} />{/if}
											{#if allow.delete}
												<dt.ActionButton label={t('delete')} icon="delete" class="text-danger-text!" onclick={() => resourceDelete.remove([dr.row.id])} />
											{/if}
										</div>
									</dt.DataCell>
								{:else if dc.col.data.field === 'label'}
									<dt.DataCell {dr} {dc} class={dr.row.kind === 'module' || dr.row.kind === 'group' ? 'font-semibold' : undefined}>
										<dt.TreeIndent depth={dr.row.depth} class="flex min-w-0 items-center gap-1.5">
											{#if dr.row.icon && ICONS.includes(dr.row.icon)}<Icon name={dr.row.icon as IconKey} size={16} />{/if}
											<span class="truncate">{dr.row.label}</span>
										</dt.TreeIndent>
									</dt.DataCell>
								{:else if dc.col.data.field === 'kind'}
									<dt.DataCell {dr} {dc}>{t(`acl_kind_${dr.row.kind}`)}</dt.DataCell>
								{:else}
									<dt.DataCell {dr} {dc} />
								{/if}
							{/snippet}
						</dt.DataRow>
					{/snippet}
				</dt.DataTable>
			</div>
		</div>
	</Page.Main>
	<Page.Drawer>
		<Drawer bind:this={drawer.ref} {@attach drawer.watch} onBeforeClose={drawer.beforeClose}>
			{#if drawer.cmd === 'create' && allow.create}
				{const form = $derived(createResource.for('create'))}
				<DrawerFormContent>
					<DrawerFormContent.Header label={t('acl_resource_create')}>{@render closeButton()}</DrawerFormContent.Header>
					<DrawerFormContent.Content boundary>
						<DrawerFormContent.Content.Form
							schema={resourceCreateSchema}
							{form}
							onIsChange={drawer.setChanged}
							{...form.preflight(resourceCreateSchema).enhance(saveResource)}
						>
							{#snippet inputs()}
								<formInput.Text label={t('acl_res_key')} field={form.fields.key} />
								<formInput.Select label={t('acl_res_kind')} field={form.fields.kind} value="page" options={kindOptions} />
								{@render resourceInputs(form.fields, { actionIds: accessId ? [accessId] : [] })}
							{/snippet}
							{#snippet buttons({ isChanged } = {})}
								{@render formButtons(Boolean(form.pending), isChanged, true)}
							{/snippet}
						</DrawerFormContent.Content.Form>
					</DrawerFormContent.Content>
				</DrawerFormContent>
			{:else if drawer.cmd === 'update' && drawer.id && allow.update}
				{const form = $derived(updateResource.for(drawer.id))}
				{const record = $derived(resourceRows.find((r) => r.id === drawer.id))}
				<DrawerFormContent>
					<DrawerFormContent.Header label={`${t('update')} - ${record?.key ?? drawer.id}`}>{@render closeButton()}</DrawerFormContent.Header>
					<DrawerFormContent.Content boundary>
						{#if record}
							<DrawerFormContent.Content.Form
								schema={resourceUpdateSchema}
								{form}
								onIsChange={drawer.setChanged}
								{...form.preflight(resourceUpdateSchema).enhance(saveResource)}
							>
								{#snippet inputs()}
									<formInput.Hidden field={form.fields.id} value={record.id} />
									<p class="text-fg-muted text-sm">{t('acl_res_key')}: <code>{record.key}</code> · {t(`acl_kind_${record.kind}`)}</p>
									{@render resourceInputs(form.fields, record)}
								{/snippet}
								{#snippet buttons({ isChanged } = {})}
									{@render formButtons(Boolean(form.pending), isChanged, false)}
								{/snippet}
							</DrawerFormContent.Content.Form>
						{:else if !resourceList.query?.current && !resourceList.query?.error}
							<Spinner center /><!-- bağlantıyla açıldı, liste henüz gelmedi -->
						{:else}
							<p>{t('error_not_found')}</p>
						{/if}
					</DrawerFormContent.Content>
				</DrawerFormContent>
			{/if}
		</Drawer>
	</Page.Drawer>
</Page>
