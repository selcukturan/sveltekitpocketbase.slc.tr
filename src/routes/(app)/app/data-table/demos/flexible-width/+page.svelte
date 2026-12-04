<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	const list = dt.createList(getList, TABLE.listParamsSchema);

	// Esnek genişlik: 'minmax(Npx,Xfr)' kolon en az N px olur, tablodaki boş alanı diğer esnek kolonlarla X oranında
	// paylaşır. Tablo her ekranda kartı doldurur. Sabit (px) kolonlar değişmez. Bir kolon elle genişletilince diğer
	// esnek kolonlar o anki genişliklerinde px'e sabitlenir (kaymasınlar diye); "Varsayılana dön" geri alır.
	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns: dt.Column<Item>[] = [
		{ field: 'id', label: 'dt_id', width: '140px' }, // sabit
		{ field: 'text_required', label: 'dt_text_required', width: 'minmax(120px,1fr)' }, // 1 pay
		{ field: 'textarea_optional', label: 'dt_textarea_optional', width: 'minmax(200px,2fr)' }, // 2 pay
		{ field: 'number_optional', label: 'dt_number_optional', type: 'number', width: '120px' }, // sabit
		{ field: 'updated', label: 'dt_updated', type: 'datetime', width: 'minmax(170px,1fr)' } // 1 pay
	];
</script>

<DemoPage description="dt_demo_flexible_width_desc" doc="kolonlar" {list}>
	<dt.DataTable {list} {columns} persist="dt-demo-flexible-width" />
</DemoPage>
