<script lang="ts" module>
	import type { Column, ColumnType } from '../types.js';

	// PocketBase'in kayda eklediği teknik alanlar ve arama için türetilen alan: görüntülemede gösterilmez
	const SYSTEM_FIELDS = ['collectionId', 'collectionName', 'expand', 'search_label'];

	export type RecordViewColumns = Record<string, { label?: string; type?: ColumnType; options?: Column<unknown>['options'] } | undefined>;
</script>

<script lang="ts">
	import type { SvelteHTMLElements } from 'svelte/elements';
	import { t } from '#lib/app/localization/index.js';
	import Value from '../Value.svelte';

	type Props = SvelteHTMLElements['dl'] & {
		record: Record<string, unknown>;
		// Tablo tanımı (TABLE.columns): sıra, etiket (çeviri anahtarı) ve tip buradan; tanımda olmayan alanlar sonra gelir
		columns?: RecordViewColumns;
		// Ek gizlenecek alanlar (sistem alanları zaten gizli)
		omit?: string[];
	};

	let { record, columns = {}, omit = [], class: classes, ...attributes }: Props = $props();

	// Etiket: tanımdaki anahtar, yoksa dt_<alan> çevirisi, o da yoksa alanın adı
	const rows = $derived.by(() => {
		const skip = new Set([...SYSTEM_FIELDS, ...omit]);
		const keys = [...Object.keys(columns).filter((key) => key in record), ...Object.keys(record).filter((key) => !(key in columns))];
		return keys
			.filter((key) => !skip.has(key))
			.map((key) => ({
				key,
				label: t(columns[key]?.label ?? `dt_${key}`, undefined, key),
				type: columns[key]?.type,
				options: columns[key]?.options,
				value: record[key]
			}));
	});
</script>

<!-- Kaydın alanları: etiket | değer. minmax(0,1fr): değer kolonu içeriğe göre büyüyüp yatay scroll üretmez;
     uzun değerler satır kaydırır -->
<dl class="grid grid-cols-[minmax(7rem,max-content)_minmax(0,1fr)] content-start gap-x-6 gap-y-3 overflow-x-hidden overflow-y-auto p-6 text-sm {classes}" {...attributes}>
	{#each rows as row (row.key)}
		<dt class="text-fg-muted font-medium wrap-break-word">{row.label}</dt>
		<dd class="min-w-0"><Value value={row.value} type={row.type} options={row.options} wrap /></dd>
	{/each}
</dl>
