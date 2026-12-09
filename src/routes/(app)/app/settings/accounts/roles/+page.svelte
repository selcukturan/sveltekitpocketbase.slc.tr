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
	import { ROLES, ROLE_TYPES, ROLE_STATUSES, TYPE_LEVELS, formatRange, roleCreateSchema, roleUpdateSchema, type RoleRow } from './page.shared';
	import { getRoles, createRole, updateRole, updateRoleCells, deleteRoles } from './page.remote';

	// Rol düzenleme (acl_roles). Ad ve durum hücrede; tip ve seviye birlikte değiştiği için yalnızca drawer'da (seviye tipin
	// aralığında olmalı: page.shared.ts → levelRange). Kurallar sunucuda ve PocketBase'de: kendi seviyesinden yüksek rol
	// oluşturulamaz ve düzenlenemez; kullanıcısı olan rol ve kendi rolü silinemez.
	const toaster = createToaster({ name: 'roles-toaster' });
	const list = dt.createList(getRoles, ROLES.listParamsSchema);
	const drawer = createHashDrawer({ noIdCommands: ['create'] });

	let table = $state<ReturnType<typeof dt.DataTable<RoleRow>>>();
	// Formda seçilen tip (undefined: henüz seçilmedi → oluşturmada user, düzenlemede rolün tipi). Tip değişince seviye
	// alanı o tipin varsayılanıyla yeniden kurulur ({#key}); rolün kendi tipine dönülürse kendi seviyesi gelir.
	let typeChoice = $state<string>();
	const open = (cmd: 'create' | 'update', id?: string) => {
		typeChoice = undefined;
		drawer.show(cmd, id);
	};

	const save = formInput.createFormSave({ list, drawer, onSuccess: toaster.success, onError: toaster.error });
	const cellEdit = dt.createCellEdit({ list, table: ROLES, save: updateRoleCells, onError: toaster.error });
	const rowDelete = dt.createRowDelete({ list, table: () => table, remove: deleteRoles, onSuccess: toaster.success, onError: toaster.error });
	// Kendinden yüksek seviyeli rolün hücreleri düzenlenemez (sunucu ve PocketBase de reddeder)
	const columns = ROLES.columnsFor<RoleRow>({
		prepend: [{ field: '_actions', type: 'actions', label: 'dt_actions' }],
		override: {
			label: { editable: (row) => row.manageable },
			status: { editable: (row) => row.manageable }
		}
	});
	const typeOptions = ROLE_TYPES.map((type) => ({ value: type, label: type }));
	const statusOptions = ROLE_STATUSES.map((status) => ({ value: status, label: status }));

	// await en sonda: await'ten sonraki kod bileşen bağlamında çalışmaz (getContext: createToaster… hata verir)
	await getMyAccess(); // ilk yükleme; tazelemeler senkron (bkz. app-layout)
	const access = $derived(getMyAccess().current?.access ?? {});
	const allow = $derived({
		create: can(access, 'settings.accounts.roles', 'create'),
		update: can(access, 'settings.accounts.roles', 'update'),
		delete: can(access, 'settings.accounts.roles', 'delete')
	});
</script>

{#snippet closeButton()}
	<input.Button icon="close" iconOnly label={t('close')} class="rounded-full!" variant="ghost" color="neutral" onclick={drawer.close} />
{/snippet}

{#snippet roleInputs(fields: typeof createRole.fields | typeof updateRole.fields, data: Partial<RoleRow>)}
	{@const type = typeChoice ?? data.type ?? 'user'}
	<formInput.Text label={t('acc_label')} field={fields.label} value={data.label} />
	<formInput.Select label={t('acc_role_type')} field={fields.type} value={type} options={typeOptions} onValueChange={({ value }) => (typeChoice = String(value))} />
	{#key type}
		<formInput.Number label={t('acc_role_level')} field={fields.level} value={type === data.type ? data.level : (TYPE_LEVELS[type] ?? 0)} />
	{/key}
	<p class="text-fg-muted -mt-2 text-sm" data-testid="acc-level-range">{t('acc_role_level_range', { type, range: formatRange(type) })}</p>
	<formInput.Select label={t('acc_role_status')} field={fields.status} value={data.status ?? 'active'} options={statusOptions} />
	<p class="text-fg-muted text-sm">{t('acc_role_level_hint')}</p>
{/snippet}

{#snippet formButtons(pending: boolean, isChanged: boolean | undefined, create: boolean)}
	<formInput.Button variant="ghost" color="neutral" label={t('close')} onclick={drawer.close} />
	<formInput.ButtonGroup>
		<formInput.Button type="reset" variant="ghost" color="neutral" label={t('form_reset')} disabled={!isChanged} />
		<formInput.Button type="submit" label={create ? t('create') : t('update')} disabled={pending || (!create && !isChanged)} />
	</formInput.ButtonGroup>
{/snippet}

<Head>
	<title>{t('acc_roles_title')} - {appName()}</title>
</Head>

<Toasts toasterName="roles-toaster" />

<Page>
	<Page.Header>
		<h1 class="text-lg font-semibold">{t('acc_roles_title')}</h1>
		<div class="ml-auto flex gap-2">
			{#if allow.create}
				<input.Button variant="filled" color="accent" label={t('acc_role_create')} onclick={() => open('create')} />
			{/if}
		</div>
	</Page.Header>
	<Page.Main>
		<div class="flex h-full min-h-0 flex-col gap-3 p-3">
			<p class="text-fg-muted px-1 text-sm">{t('acc_roles_hint')}</p>
			<div class="border-line flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border" data-testid="acc-roles">
				<dt.DataTable
					bind:this={table}
					{list}
					{columns}
					{...allow.update ? cellEdit : {}}
					onKeyDown={allow.delete ? rowDelete.onKeyDown : undefined}
					onRowActivate={(row) => allow.update && row.manageable && open('update', row.id)}
					onError={(error) => toaster.error(error)}
					persist="acc-roles"
					rowClass={(row) => (row.status === 'active' ? undefined : 'opacity-50')}
				>
					{#snippet actions(row)}
						{#if allow.update && row.manageable}<dt.ActionButton label={t('update')} icon="update" onclick={() => open('update', row.id)} />{/if}
						{#if allow.delete && row.manageable}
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
				{@const form = createRole.for('create')}
				<DrawerFormContent>
					<DrawerFormContent.Header label={t('acc_role_create')}>{@render closeButton()}</DrawerFormContent.Header>
					<DrawerFormContent.Content boundary>
						<DrawerFormContent.Content.Form schema={roleCreateSchema} {form} onIsChange={drawer.setChanged} {...form.preflight(roleCreateSchema).enhance(save)}>
							{#snippet inputs()}
								{@render roleInputs(form.fields, {})}
							{/snippet}
							{#snippet buttons({ isChanged } = {})}
								{@render formButtons(Boolean(form.pending), isChanged, true)}
							{/snippet}
						</DrawerFormContent.Content.Form>
					</DrawerFormContent.Content>
				</DrawerFormContent>
			{:else if drawer.cmd === 'update' && drawer.id && allow.update}
				{@const form = updateRole.for(drawer.id)}
				{@const record = list.query?.current?.find((r) => r.id === drawer.id)}
				<DrawerFormContent>
					<DrawerFormContent.Header label={`${t('update')} - ${record?.label ?? drawer.id}`}>{@render closeButton()}</DrawerFormContent.Header>
					<DrawerFormContent.Content boundary>
						{#if !record}
							<p>{t('error_not_found')}</p>
						{:else if !record.manageable}
							<p class="text-danger-text text-sm">{t('acc_level_ceiling')}</p>
						{:else}
							<DrawerFormContent.Content.Form schema={roleUpdateSchema} {form} onIsChange={drawer.setChanged} {...form.preflight(roleUpdateSchema).enhance(save)}>
								{#snippet inputs()}
									<formInput.Hidden field={form.fields.id} value={record.id} />
									{@render roleInputs(form.fields, record)}
								{/snippet}
								{#snippet buttons({ isChanged } = {})}
									{@render formButtons(Boolean(form.pending), isChanged, false)}
								{/snippet}
							</DrawerFormContent.Content.Form>
						{/if}
					</DrawerFormContent.Content>
				</DrawerFormContent>
			{/if}
		</Drawer>
	</Page.Drawer>
</Page>
