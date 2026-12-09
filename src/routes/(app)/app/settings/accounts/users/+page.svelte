<script lang="ts">
	import { appName } from '#lib/app/settings.js';
	import { t } from '#lib/app/localization/index.js';
	import { Page, Head, DrawerFormContent } from '#lib/components/templates/index.js';
	import * as input from '#lib/components/ui/inputs/index.js';
	import * as formInput from '#lib/components/ui/form_inputs/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { Drawer, createHashDrawer } from '#lib/components/ui/drawer/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import { Icon } from '#lib/components/icons/index.js';
	import { tooltip } from '#lib/attachments/index.js';
	import { can } from '#lib/app/acl/access.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';
	import { USERS, userCreateSchema, userUpdateSchema, type UserRow } from './page.shared';
	import { getUsers, getUser, getRoleOptions, createUser, updateUser, updateUserCells, deleteUsers } from './page.remote';

	// Kullanıcı düzenleme (sys_users). Görünen ad, ad, soyad ve giriş yapabilir hücrede; e-posta, roller ve şifre satırı
	// açınca (drawer). Kurallar sunucuda ve PocketBase'de: kendi seviyesinden yüksek kullanıcı düzenlenemez, yüksek rol
	// verilemez; kendini silemez, kendi rollerini ve girişini değiştiremez.
	const toaster = createToaster({ name: 'users-toaster' });
	const list = dt.createList(getUsers, USERS.listParamsSchema, { autoLoad: true });
	const roleQuery = getRoleOptions();
	const drawer = createHashDrawer({ noIdCommands: ['create'] });

	let table = $state<ReturnType<typeof dt.DataTable<UserRow>>>();

	const save = formInput.createFormSave({ list, drawer, onSuccess: toaster.success, onError: toaster.error });
	const cellEdit = dt.createCellEdit({ list, table: USERS, save: updateUserCells, onError: toaster.error });
	const rowDelete = dt.createRowDelete({ list, table: () => table, remove: deleteUsers, onSuccess: toaster.success, onError: toaster.error });
	// Kendinden yüksek seviyeli kullanıcının hücreleri düzenlenemez (sunucu ve PocketBase de reddeder)
	const columns = USERS.columnsFor<UserRow>({
		prepend: [{ field: '_actions', type: 'actions', label: 'dt_actions' }],
		override: {
			label: { editable: (row) => row.manageable },
			verified: { editable: (row) => row.manageable },
			name: { editable: (row) => row.manageable },
			surname: { editable: (row) => row.manageable }
		}
	});

	// Rol seçenekleri: verilebilenler (kendi seviyesine kadar) ve kullanıcının zaten sahip oldukları (görünsün diye)
	const roleOptions = (held: string[] = []) =>
		(roleQuery.current ?? []).filter((r) => r.assignable || held.includes(r.id)).map((r) => ({ value: r.id, label: `${r.label} (${r.level ?? 0})` }));

	// await en sonda: await'ten sonraki kod bileşen bağlamında çalışmaz (getContext: createToaster… hata verir)
	await getMyAccess(); // ilk yükleme; tazelemeler senkron (bkz. app-layout)
	const access = $derived(getMyAccess().current?.access ?? {});
	const allow = $derived({
		create: can(access, 'settings.accounts.users', 'create'),
		update: can(access, 'settings.accounts.users', 'update'),
		delete: can(access, 'settings.accounts.users', 'delete')
	});
</script>

{#snippet userInputs(fields: typeof createUser.fields | typeof updateUser.fields, data: Partial<UserRow>, create: boolean)}
	<formInput.Email label={t('acc_user_email')} field={fields.email} value={data.email} />
	<formInput.Text label={t('acc_label')} field={fields.label} value={data.label} />
	<formInput.Text label={t('acc_user_name')} field={fields.name} value={data.name} />
	<formInput.Text label={t('acc_user_surname')} field={fields.surname} value={data.surname} />
	<formInput.Select label={t('acc_user_role')} field={fields.role} value={data.roleIds ?? []} options={roleOptions(data.roleIds)} />
	<formInput.Bool label={t('acc_user_verified')} text={t('acc_user_verified_text')} field={fields.verified} value={data.verified ?? true} />
	<formInput.Password label={create ? t('acc_user_password') : t('acc_user_password_new')} field={fields._password} />
	<formInput.Password label={t('acc_user_password_confirm')} field={fields._passwordConfirm} />
	{#if !create}<p class="text-fg-muted text-sm">{t('acc_user_password_hint')}</p>{/if}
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

<Head>
	<title>{t('acc_users_title')} - {appName()}</title>
</Head>

<Toasts toasterName="users-toaster" />

<Page>
	<Page.Header>
		<Page.Header.Table>
			<dt.FilterBar {list} filters={USERS.filters} />
			<span class="bg-line mx-1 hidden h-6 w-px sm:block" aria-hidden="true"></span>
			<button
				type="button"
				class="slc-icon-button border-line-strong border disabled:cursor-not-allowed disabled:opacity-50"
				aria-label={t('refresh')}
				onclick={list.refresh}
				disabled={list.loading}
				{@attach tooltip(t('refresh'))}
			>
				<Icon name={list.loading ? 'loader' : 'refresh'} size={16} class={list.loading ? 'animate-spin' : ''} />
			</button>
			{#snippet actions()}
				{#if allow.create}
					<button type="button" class="slc-btn-primary h-9 px-3" onclick={() => drawer.show('create')}>
						<Icon name="plus" size={16} />
						{t('acc_user_create')}
					</button>
				{/if}
			{/snippet}
		</Page.Header.Table>
	</Page.Header>
	<Page.Main>
		<Page.Main.Table>
			<dt.DataTable
				bind:this={table}
				{list}
				{columns}
				{...allow.update ? cellEdit : {}}
				onKeyDown={allow.delete ? rowDelete.onKeyDown : undefined}
				onRowActivate={(row) => allow.update && row.manageable && drawer.show('update', row.id)}
				onError={(error) => toaster.error(error)}
				persist="acc-users"
				freezeLeft={2}
				rowClass={(row) => (row.verified ? undefined : 'opacity-50')}
			>
				{#snippet actions(row)}
					{#if allow.update && row.manageable}<dt.ActionButton label={t('update')} icon="update" onclick={() => drawer.show('update', row.id)} />{/if}
					{#if allow.delete && row.manageable}<dt.ActionButton
							label={t('delete')}
							icon="delete"
							class="text-danger-text!"
							onclick={() => rowDelete.remove([row.id])}
						/>{/if}
				{/snippet}
			</dt.DataTable>
		</Page.Main.Table>
	</Page.Main>
	<Page.Drawer>
		<Drawer bind:this={drawer.ref} {@attach drawer.watch} onBeforeClose={drawer.beforeClose}>
			{#if drawer.cmd === 'create' && allow.create}
				{@const form = createUser.for('create')}
				<DrawerFormContent>
					<DrawerFormContent.Header label={t('acc_user_create')}>{@render closeButton()}</DrawerFormContent.Header>
					<DrawerFormContent.Content boundary>
						<DrawerFormContent.Content.Form schema={userCreateSchema} {form} onIsChange={drawer.setChanged} {...form.preflight(userCreateSchema).enhance(save)}>
							{#snippet inputs()}
								{@render userInputs(form.fields, {}, true)}
							{/snippet}
							{#snippet buttons({ isChanged } = {})}
								{@render formButtons(Boolean(form.pending), isChanged, true)}
							{/snippet}
						</DrawerFormContent.Content.Form>
					</DrawerFormContent.Content>
				</DrawerFormContent>
			{:else if drawer.cmd === 'update' && drawer.id && allow.update}
				{@const form = updateUser.for(drawer.id)}
				<DrawerFormContent>
					<DrawerFormContent.Header label={`${t('update')} - ${drawer.id}`}>{@render closeButton()}</DrawerFormContent.Header>
					<DrawerFormContent.Content boundary>
						{@const record = await getUser({ id: drawer.id, timestamp: Date.now() })}
						{#if !record.manageable}
							<p class="text-danger-text text-sm">{t('acc_level_ceiling')}</p>
						{:else}
							<DrawerFormContent.Content.Form schema={userUpdateSchema} {form} onIsChange={drawer.setChanged} {...form.preflight(userUpdateSchema).enhance(save)}>
								{#snippet inputs()}
									<formInput.Hidden field={form.fields.id} value={record.id} />
									{@render userInputs(form.fields, record, false)}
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
