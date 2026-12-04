<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { Icon } from '#lib/components/icons/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Olaylar: bir şey olduğunda tablo callback prop'u çağırır (onX(payload)); bind: yok. Günlükte art arda gelen aynı
	// olay tek satırda güncellenir (aralık ve görünen satırlar kaydırırken sık değişir).
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>({ prepend: [{ field: '_select', type: 'select' }] });

	type Entry = { id: number; name: string; detail: string };
	let log = $state<Entry[]>([]);
	let nextId = 0;
	function record(name: string, detail: string) {
		if (log[0]?.name === name) log[0] = { ...log[0], detail };
		else log = [{ id: nextId++, name, detail }, ...log].slice(0, 50);
	}
	const cell = (e: { field: string; rowIndex: number }) => `${e.field} · ${e.rowIndex + 1}`;
</script>

<DemoPage description="dt_demo_events_desc" doc="olaylar" {list}>
	<dt.DataTable
		{list}
		{columns}
		selection="multiple"
		persist="dt-demo-events"
		onLoad={(e) => record('onLoad', `${e.reason} · ${e.items.length} / ${e.totalItems}`)}
		onError={(error) => record('onError', error.message)}
		onRowClick={(row) => record('onRowClick', row.id)}
		onRowActivate={(row) => record('onRowActivate', row.id)}
		onCellClick={(e) => record('onCellClick', cell(e))}
		onCellDblClick={(e) => record('onCellDblClick', cell(e))}
		onActiveCellChange={(e) => record('onActiveCellChange', e ? cell(e) : '—')}
		onSelectionChange={(ids) => record('onSelectionChange', `${ids.length}`)}
		onRangeChange={(info) => record('onRangeChange', info ? `${info.count} · Σ ${info.sum}` : '—')}
		onVisibleRowsChange={(rows) => record('onVisibleRowsChange', `${rows.first + 1}–${rows.last + 1} / ${rows.total}`)}
		onCopy={(info) => record('onCopy', `${info.rows} × ${info.cols}${info.partial ? ' (partial)' : ''}`)}
	/>
	{#snippet info()}
		<div class="relative w-full">
			<ol class="h-28 w-full overflow-auto pr-24 font-mono text-xs" aria-live="polite">
				{#each log as entry (entry.id)}
					<li><span class="text-accent-text">{entry.name}</span> {entry.detail}</li>
				{:else}
					<li>{t('dt_demo_events_empty')}</li>
				{/each}
			</ol>
			{#if log.length}
				<button type="button" class="slc-btn-outline absolute top-0 right-0 h-8 gap-1.5 px-2.5 text-xs" onclick={() => (log = [])}>
					<Icon name="delete" size={14} />
					{t('dt_demo_events_clear')}
				</button>
			{/if}
		</div>
	{/snippet}
</DemoPage>
