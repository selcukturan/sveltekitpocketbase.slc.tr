<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Filtreler tablo tanımındaki filter işaretinden (TABLE.filters): türü kolondan gelir (options → seçim, number →
	// aralık, date/datetime → tarih aralığı, bool → evet/hayır, diğerleri → içerir). Sunucu aynı tanımla doğrular ve
	// güvenli PocketBase filtresine çevirir (TABLE.filters.toPb). Filtreler birlikte (VE) uygulanır.
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>();
</script>

<DemoPage description="dt_demo_filters_desc" doc="filtreler-definefilters-filterbar" {list}>
	{#snippet tools()}
		<dt.FilterBar {list} filters={TABLE.filters} />
	{/snippet}
	<dt.DataTable {list} {columns} persist="dt-demo-filters" />
</DemoPage>
