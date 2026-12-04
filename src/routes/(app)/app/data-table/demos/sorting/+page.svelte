<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Sıralama ve sayfalama ListState'te (list.setSort, list.paginate); tablo başlık tıklamalarını ve alt bardaki
	// sayfalamayı buraya bağlar. Sıralanabilir kolonlar ve varsayılan sıralama tablo tanımından (sortable, defaultSort);
	// sunucu başka alanı kabul etmez. Sayfa boyutu en fazla 1000.
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>();
</script>

<DemoPage description="dt_demo_sorting_desc" doc="sıralama" {list}>
	<dt.DataTable {list} {columns} persist="dt-demo-sorting" />
	{#snippet info()}
		<code>{list.sort ? t('dt_demo_sort', { sort: list.sort }) : t('dt_demo_sort_none')}</code>
	{/snippet}
</DemoPage>
