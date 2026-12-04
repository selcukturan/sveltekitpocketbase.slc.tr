<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Klavye: tablo tek bir Tab durağıdır; gezinme aktif hücreyle (aria-activedescendant). Ctrl/⌘+C seçimi (yoksa aktif
	// hücreyi) sekmeyle ayrılmış metin olarak kopyalar ve tablo kendi "Kopyalandı" bildirimini gösterir. Düzenleme yok:
	// onCellEdit verilmediği için yazmak, F2 ve yapıştırma bir şey yapmaz.
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>();

	let active = $state<{ field: string; row: number }>();
	let copied = $state<{ rows: number; cols: number }>();
</script>

<DemoPage description="dt_demo_keyboard_desc" doc="klavye-ve-fare" {list}>
	<dt.DataTable
		{list}
		{columns}
		persist="dt-demo-keyboard"
		onActiveCellChange={(cell) => (active = cell ? { field: cell.field, row: cell.rowIndex + 1 } : undefined)}
		onCopy={({ rows, cols }) => (copied = { rows, cols })}
	/>
	{#snippet info()}
		{#if active}<span>{t('dt_demo_active_cell', { field: active.field, row: active.row })}</span>{/if}
		{#if copied}<span class="ml-auto">{t('dt_demo_copied', { rows: copied.rows, cols: copied.cols })}</span>{/if}
	{/snippet}
</DemoPage>
