<script lang="ts">
	import { getSelectedLang } from '#lib/app/localization/index.js';
	import { numberFormat, dateFormat, DATETIME } from './utils/format.js';
	import { kindOf, isEmpty, optionLabel } from './utils/value.js';
	import { parsePbDate } from '#lib/utils/timezone.js';
	import type { Column, ColumnType } from './types.js';

	// wrap: false → tablo hücresi (tek satır, taşan kısım …); true → detay görünümü (satır kaydırır, liste etiket olur)
	// options: kolonun seçenekleri; { value, label } verilmişse değer yerine etiketi gösterilir (optionLabel)
	let { value: raw, type, wrap = false, options }: { value: unknown; type?: ColumnType; wrap?: boolean; options?: Column<unknown>['options'] } = $props();
	const value = $derived(optionLabel(options, raw));

	// Tip kuralı ve tarih ayrıştırma dışa aktarmayla ortak (utils/value.ts, utils/timezone.ts)
	const kind = $derived(kindOf(type, value));
	const locale = $derived(getSelectedLang());

	const text = $derived.by(() => {
		if (isEmpty(value)) return '';
		switch (kind) {
			case 'number':
				return typeof value === 'number' ? numberFormat(locale).format(value) : String(value);
			case 'date': {
				const d = parsePbDate(value);
				return d ? dateFormat(locale).format(d) : String(value);
			}
			case 'datetime': {
				const d = parsePbDate(value);
				return d ? dateFormat(locale, DATETIME).format(d) : String(value);
			}
			case 'list':
				return Array.isArray(value) ? value.join(', ') : String(value);
			case 'json':
				return JSON.stringify(value, null, wrap ? 2 : undefined);
			default:
				return String(value);
		}
	});
</script>

{#if kind === 'bool'}
	<span class={value ? 'text-success-text' : 'text-fg-subtle'} aria-label={String(Boolean(value))}>{value ? '✓' : '—'}</span>
{:else if !wrap}
	<!-- Tablo hücresi: boş ve dolu aynı span (satır geri dönüşümünde dal değişip düğüm yeniden kurulmasın). Kesilmişse tam
	     metin ipucunda: hücre başına attachment yok, DataTable'daki tooltipDelegate fare üzerine gelince okur. -->
	<span class={['block min-w-0 truncate', text === '' && 'text-fg-subtle']} data-slc-value>{text || '—'}</span>
{:else if text === ''}
	<span class="text-fg-subtle">—</span>
{:else if kind === 'list' && Array.isArray(value)}
	<span class="flex flex-wrap gap-1">
		{#each value as item, i (i)}
			<span class="bg-muted text-fg max-w-full rounded px-1.5 py-0.5 text-xs break-all">{String(item)}</span>
		{/each}
	</span>
{:else if kind === 'json'}
	<pre class="bg-subtle max-h-60 overflow-auto rounded p-2 text-xs break-all whitespace-pre-wrap">{text}</pre>
{:else}
	<!-- wrap-break-word -->
	<span class="block wrap-anywhere whitespace-pre-wrap">{text}</span>
{/if}
