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
	import { ROLES, ROLE_TYPES, ROLE_STATUSES, TYPE_LEVELS, roleCreateSchema, type RoleRow } from './page.shared';
	import { getRoles, createRole, updateRoleCells, deleteRoles } from './page.remote';

	// Rol düzenleme (acl_roles). Ad, tip, seviye ve durum hücrede düzenlenir. Kurallar sunucuda ve PocketBase'de:
	// kendi seviyesinden yüksek rol oluşturulamaz ve düzenlenemez; kullanıcısı olan rol ve kendi rolü silinemez.
	const toaster = createToaster({ name: 'roles-toaster' });
	const list = dt.createList(getRoles, ROLES.listParamsSchema);
	const drawer = createHashDrawer({ noIdCommands: ['create'] });

	let table = $state<ReturnType<typeof dt.DataTable<RoleRow>>>();
	let newType = $state('user'); // oluşturma formunda seçilen tip: seviye bu tipin varsayılanıyla dolar

	const save = formInput.createFormSave({ list, drawer, onSuccess: toaster.success, onError: toaster.error });
	const cellEdit = dt.createCellEdit({ list, table: ROLES, save: updateRoleCells, onError: toaster.error });
	const rowDelete = dt.createRowDelete({ list, table: () => table, remove: deleteRoles, onSuccess: toaster.success, onError: toaster.error });
	// Kendinden yüksek seviyeli rolün hücreleri düzenlenemez (sunucu ve PocketBase de reddeder)
	const columns = ROLES.columnsFor<RoleRow>({
		prepend: [{ field: '_actions', type: 'actions', label: 'dt_actions' }],
		override: {
			label: { editable: (row) => row.manageable },
			type: { editable: (row) => row.manageable },
			level: { editable: (row) => row.manageable },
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

<Head>
	<title>{t('acc_roles_title')} - {appName()}</title>
</Head>

<Toasts toasterName="roles-toaster" />

<Page>
	<Page.Header>
		<h1 class="text-lg font-semibold">{t('acc_roles_title')}</h1>
		<div class="ml-auto flex gap-2">
			{#if allow.create}
				<input.Button
					variant="filled"
					color="accent"
					label={t('acc_role_create')}
					onclick={() => {
						newType = 'user';
						drawer.show('create');
					}}
				/>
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
					onError={(error) => toaster.error(error)}
					persist="acc-roles"
					rowClass={(row) => (row.status === 'active' ? undefined : 'opacity-50')}
				>
					{#snippet actions(row)}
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
								<formInput.Text label={t('acc_label')} field={form.fields.label} />
								<formInput.Select
									label={t('acc_role_type')}
									field={form.fields.type}
									value={newType}
									options={typeOptions}
									onValueChange={({ value }) => (newType = String(value))}
								/>
								{#key newType}
									<formInput.Number label={t('acc_role_level')} field={form.fields.level} value={TYPE_LEVELS[newType] ?? 0} />
								{/key}
								<formInput.Select label={t('acc_role_status')} field={form.fields.status} value="active" options={statusOptions} />
								<p class="text-fg-muted text-sm">{t('acc_role_level_hint')}</p>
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
