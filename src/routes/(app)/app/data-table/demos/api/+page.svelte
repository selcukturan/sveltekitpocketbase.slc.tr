<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Dışarıdan erişim: bind:this ile tablonun helpers (komutlar) ve states (okuma) üyeleri. Durumun sahibi tablodur:
	// başlangıç değeri prop, değişiklik helpers, izleme callback (onSelectionChange).
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>({ prepend: [{ field: '_select', type: 'select' }] });
	let table = $state<ReturnType<typeof dt.DataTable<Item>>>();

	let selected = $state(0);
	let freezeLeft = $state(0);
	const DENSITIES: dt.Density[] = ['compact', 'normal', 'relaxed'];
	const BORDERS: dt.Borders[] = ['horizontal', 'vertical', 'both', 'none'];
	let density = $state(0);
	let borders = $state(0);

	const next = (i: number, length: number) => (i + 1) % length;
	const selectFirst = () => table?.helpers.setSelected((list.query?.current?.items ?? []).slice(0, 3).map((item) => item.id));
	const toggleFreeze = () => table?.helpers.setFreeze('freezeLeft', (freezeLeft = freezeLeft ? 0 : 2));
	const cycleDensity = () => table?.helpers.setDensity(DENSITIES[(density = next(density, DENSITIES.length))]);
	const cycleBorders = () => table?.helpers.setBorders(BORDERS[(borders = next(borders, BORDERS.length))]);
	const reset = () => {
		table?.helpers.resetLayout();
		freezeLeft = density = borders = 0;
	};
</script>

<DemoPage description="dt_demo_api_desc" {list}>
	{#snippet tools()}
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={() => table?.helpers.copy()}>{t('dt_copy')}</button>
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={() => table?.helpers.focus()}>{t('dt_demo_focus')}</button>
		<!-- Yerleşik düğme kapalı (exportable={false}); aynı işi sayfanın düğmesi yapar -->
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={() => table?.helpers.exportXlsx()}>{t('dt_export')}</button>
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={selectFirst}>{t('dt_demo_select_first')}</button>
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={() => table?.helpers.clearSelection()}>{t('dt_clear_selection')}</button>
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={toggleFreeze}>{t('dt_demo_freeze_left', { count: freezeLeft })}</button>
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={cycleDensity}>{t('dt_demo_density', { value: t(`dt_density_${DENSITIES[density]}`) })}</button>
		<button type="button" class="slc-btn-outline h-9 px-3" onclick={cycleBorders}>{t('dt_demo_borders', { value: t(`dt_borders_${BORDERS[borders]}`) })}</button>
		<button type="button" class="slc-btn-ghost h-9 px-3" onclick={reset}>{t('dt_reset_layout')}</button>
	{/snippet}
	<dt.DataTable bind:this={table} {list} {columns} selection="multiple" persist="dt-demo-api" exportable={false} onSelectionChange={(ids) => (selected = ids.length)} />
	{#snippet info()}
		<span>{t('dt_selected', { count: selected })}</span>
		<span class="ml-auto">{t('dt_demo_loading', { value: String(table?.states.loading ?? false) })}</span>
	{/snippet}
</DemoPage>
