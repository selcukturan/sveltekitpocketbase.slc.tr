<script lang="ts">
	import { t, getSelectedLang } from '#lib/app/localization/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Satır seçimi: seçimin sahibi tablodur; sayfa değişiklikleri onSelectionChange ile izler (id'lerle, sayfalar arası
	// korunur). Hücre aralığı: Shift, sürükleme, Ctrl/⌘ ile çoklu alan; özet onRangeChange ile okunur.
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>({ prepend: [{ field: '_select', type: 'select' }] });

	let selected = $state<string[]>([]);
	let range = $state<dt.RangeInfo>();
	const format = (n: number) => n.toLocaleString(getSelectedLang(), { maximumFractionDigits: 2 });
</script>

<DemoPage description="dt_demo_selection_desc" doc="satır-seçimi" {list}>
	<dt.DataTable
		{list}
		{columns}
		selection="multiple"
		freezeLeft={1}
		persist="dt-demo-selection"
		onSelectionChange={(ids) => (selected = ids as string[])}
		onRangeChange={(info) => (range = info)}
	/>
	{#snippet info()}
		<span>{selected.length ? t('dt_selected', { count: selected.length }) : t('dt_demo_no_selection')}</span>
		{#if selected.length}<code class="truncate">{selected.slice(0, 5).join(', ')}{selected.length > 5 ? ', …' : ''}</code>{/if}
		{#if range}<span class="ml-auto">{t('dt_demo_range', { count: range.count, sum: format(range.sum) })}</span>{/if}
	{/snippet}
</DemoPage>
