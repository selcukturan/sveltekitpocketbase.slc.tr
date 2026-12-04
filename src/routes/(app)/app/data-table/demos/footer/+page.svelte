<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Footer satırları: her satır alan → değer. Kısayollar sum(n), avg(n), min(n), max(n) (n: basamak), count(); fonksiyon
	// (items) => değer; diğer her şey metin (çeviri anahtarıysa çevrilir). Hesaplar yüklü satırlardan (bu sayfa) yapılır.
	// Tüm kayıtların toplamı gerekiyorsa sunucuda hesaplanıp düz değer olarak verilir.
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>();
	const footers: dt.Footer<Item>[] = [
		{ text_required: 'dt_footer_sum', number_optional: 'sum(2)', date_optional: 'count()' },
		{ text_required: 'dt_footer_avg', number_optional: 'avg(2)', bool_optional: (items) => `${items.filter((item) => item.bool_optional).length} ✓` },
		{ text_required: 'dt_footer_min', number_optional: 'min()' },
		{ text_required: 'dt_footer_max', number_optional: 'max()' }
	];
</script>

<DemoPage description="dt_demo_footer_desc" doc="footer" {list}>
	<dt.DataTable {list} {columns} {footers} persist="dt-demo-footer" />
</DemoPage>
