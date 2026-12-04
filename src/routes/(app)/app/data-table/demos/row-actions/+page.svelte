<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList, deleteRecords } from '../../crud/simple/page.remote';

	// Satır eylemleri: işlem kolonu (actions snippet'i, dt.ActionButton), sağ tık menüsü (contextMenu snippet'i,
	// dt.MenuItem) ve silme (dt.createRowDelete: onay, silme, seçimden çıkarma, bildirim; Delete tuşu). Sağ tıklanan satır
	// seçimdeyse menü tüm seçim için çalışır (targetsOf). onRowActivate: çift tıklama ya da Enter.
	const toaster = createToaster({ name: 'page-toaster' });
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	let table = $state<ReturnType<typeof dt.DataTable<Item>>>(); // seçim tablodan okunur (createRowDelete)
	const rowDelete = dt.createRowDelete({ list, table: () => table, remove: deleteRecords, onSuccess: toaster.success, onError: toaster.error });

	const columns = TABLE.columnsFor<Item>({
		prepend: [
			{ field: '_select', type: 'select' },
			{ field: '_actions', type: 'actions', label: 'dt_actions' }
		]
	});
	const activate = (row: Item) => toaster.add({ type: 'info', title: t('dt_demo_row_activated', { id: row.id }) });
</script>

<Toasts toasterName="page-toaster" />

<DemoPage description="dt_demo_row_actions_desc" doc="satır-silme-createrowdelete" {list}>
	<dt.DataTable
		bind:this={table}
		{list}
		{columns}
		selection="multiple"
		freezeLeft={2}
		persist="dt-demo-row-actions"
		onKeyDown={rowDelete.onKeyDown}
		onRowActivate={activate}
	>
		{#snippet actions(row)}
			<dt.ActionButton label={t('view')} icon="view" onclick={() => activate(row)} />
			<dt.ActionButton label={t('delete')} icon="delete" class="text-danger-text!" onclick={() => rowDelete.remove([row.id])} />
		{/snippet}
		{#snippet contextMenu(row)}
			{@const targets = rowDelete.targetsOf(row.id)}
			<dt.MenuItem label={t('view')} onclick={() => activate(row)} />
			<dt.MenuItem label={t('dt_copy')} onclick={() => table?.helpers.copy()} />
			<dt.MenuItem label={targets.length > 1 ? `${t('delete')} (${targets.length})` : t('delete')} danger onclick={() => rowDelete.remove(targets)} />
		{/snippet}
	</dt.DataTable>
</DemoPage>
