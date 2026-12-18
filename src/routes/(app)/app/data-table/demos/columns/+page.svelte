<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	const list = dt.createList(getList, TABLE.listParamsSchema);

	// Kolon tipleri ve sabit genişlikler. width verilmezse tipin varsayılanı (px, dt.DEFAULT_COLUMN_WIDTHS) kullanılır.
	// Hizalama verilmezse: number/date/datetime sağda, bool ortada, diğerleri solda. Tanımda sıralanabilir olmayan
	// alanlarda sortable: false (sunucu yalnızca tanımdaki sortable alanları kabul eder).
	const OS = [
		{ value: 'linux', label: 'Linux' },
		{ value: 'mac', label: 'macOS' },
		{ value: 'windows', label: 'Windows' }
	];
	const LANGS = [
		{ value: 'html', label: 'HTML' },
		{ value: 'css', label: 'CSS' },
		{ value: 'javascript', label: 'JavaScript' }
	];
	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns: dt.Column<Item>[] = [
		{ field: 'id', label: 'dt_id', width: '140px', resizeable: false }, // genişletilemez
		{ field: 'text_required', label: 'dt_text_required' }, // text: 160px
		{ field: 'number_optional', label: 'dt_number_optional', type: 'number' }, // dile göre biçim, sağda
		{ field: 'bool_optional', label: 'dt_bool_optional', type: 'bool' }, // ✓, ortada
		{ field: 'date_optional', label: 'dt_date_optional', type: 'date' }, // takvim günü
		{ field: 'datetime_optional', label: 'dt_datetime_optional', type: 'datetime' }, // uygulama saat diliminde
		// options { value, label }: hücrede, kayıt görünümünde ve Excel'de değer yerine etiket (tip yok: değerden tahmin)
		{ field: 'select_optional_single', label: 'dt_select_optional_single', align: 'center', options: OS },
		{ field: 'select_optional_multiple', label: 'dt_select_optional_multiple', type: 'list', options: LANGS }, // virgülle
		{ field: 'relation_optional_multiple', label: 'dt_relation_optional_multiple', type: 'list', sortable: false },
		{ field: 'email_optional', label: 'dt_email_optional', width: '220px', sortable: false },
		{ field: 'url_optional', label: 'dt_url_optional', width: '220px', sortable: false },
		{ field: 'textarea_optional', label: 'dt_textarea_optional', width: '320px', sortable: false }, // uzun metin … ile kısalır
		{ field: 'updated', label: 'dt_updated', type: 'datetime', hidden: true } // gizli: "Kolonlar" menüsünden açılır
	];
</script>

<DemoPage description="dt_demo_columns_desc" {list}>
	<dt.DataTable {list} {columns} persist="dt-demo-columns" />
</DemoPage>
