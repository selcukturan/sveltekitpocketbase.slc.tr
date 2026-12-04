<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList, updateCells } from '../../crud/simple/page.remote';

	// Hücre düzenleme: düzenlenebilir alanlar ve doğrulamaları tablo tanımında (edit); dt.createCellEdit doğrulamayı
	// (validateCell), anında göstermeyi (withOverride), kaydetmeyi ve hata bildirimini tek yerde verir. Yapıştırma
	// (Ctrl/⌘+V) tek istekte kaydedilir. Sunucu aynı şemayla doğrular ve izni denetler (updateCells).
	const toaster = createToaster({ name: 'page-toaster' });
	const list = dt.createList(getList, TABLE.listParamsSchema);
	const cellEdit = dt.createCellEdit({ list, table: TABLE, save: updateCells, onError: toaster.error });

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	// override.editable yalnızca daraltır: onaylı satırlarda text_optional düzenlenemez (yalnızca arayüz; sunucuda kural
	// gerekiyorsa tanımdaki editable kullanılır, bkz. TABLE.canEdit)
	const columns = TABLE.columnsFor<Item>({ override: { text_optional: { editable: (row) => !row.bool_optional } } });
</script>

<Toasts toasterName="page-toaster" />

<DemoPage description="dt_demo_cell_edit_desc" doc="hücre-düzenleme" {list}>
	<dt.DataTable {list} {columns} {...cellEdit} persist="dt-demo-cell-edit" rowClass={(row) => (row.bool_optional ? 'font-semibold' : undefined)} />
</DemoPage>
