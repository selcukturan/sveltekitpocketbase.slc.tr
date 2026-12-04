<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// En kısa kullanım: liste (filtre + sayfalama + sıralama + sorgu) ve elle yazılmış kolonlar. Bu kadarla sayfalama,
	// sıralama (Ctrl ile çoklu), sanal kaydırma, hücre gezinmesi, aralık seçimi, Ctrl+C, kolon genişletme/gizleme/sabitleme
	// ve görünüm ayarları çalışır. Veri kaynağı Basit CRUD'un remote fonksiyonları (sıralanabilir alanlar tanımdan).
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns: dt.Column<Item>[] = [
		{ field: 'id', label: 'dt_id' },
		{ field: 'text_required', label: 'dt_text_required' },
		{ field: 'number_optional', label: 'dt_number_optional', type: 'number' },
		{ field: 'updated', label: 'dt_updated', type: 'datetime' }
	];
</script>

<DemoPage description="dt_demo_basic_desc" doc="hızlı-başlangıç" {list}>
	<dt.DataTable {list} {columns} persist="dt-demo-basic" />
</DemoPage>
