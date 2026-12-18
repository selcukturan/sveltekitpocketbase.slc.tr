<script lang="ts" generics="TData extends Row">
	import { tooltip, tooltipDelegate } from '#lib/attachments/index.js';
	import { t } from '#lib/app/localization/index.js';
	import type { Row, HeaderRowType, DataRowType, FooterRowType } from './types.js';
	import Pagination from './parts/Pagination.svelte';
	import PerPage, { PER_PAGE_OPTIONS } from './parts/PerPage.svelte';
	import ColumnToggler from './parts/ColumnToggler.svelte';
	import TableSettings from './parts/TableSettings.svelte';
	import ExportButton from './parts/ExportButton.svelte';
	import ContextMenu from './parts/ContextMenu.svelte';
	import { createTableContext, type MainProps, type RangeInfo } from './state/context.svelte.js';
	import { getSelectedLang } from '#lib/app/localization/index.js';
	import { numberFormat, NUMBER_2 } from './utils/format.js';
	import { untrack } from 'svelte';
	import { fly } from 'svelte/transition';
	import HeaderRow from './HeaderRow.svelte';
	import HeaderCell from './HeaderCell.svelte';
	import DataRow from './DataRow.svelte';
	import DataCell from './DataCell.svelte';
	import FooterRow from './FooterRow.svelte';
	import FooterCell from './FooterCell.svelte';

	let props: MainProps<TData> = $props();

	// svelte-ignore state_referenced_locally
	const context = createTableContext<TData>(props); // init

	// Parent kullanımı: tableRef?.helpers.setFreeze('freezeLeft', 2) | tableRef?.helpers.resetLayout()
	export const helpers = context.helpers;

	// "1–30 / 245" bilgisi
	const rangeFrom = $derived(context.totalItems === 0 ? 0 : (context.page - 1) * context.perPage + 1);
	const rangeTo = $derived(Math.min(context.page * context.perPage, context.totalItems));

	// Görünen satırlar → onVisibleRowsChange (visibleRows yalnızca aralık değişince yeni nesne üretir)
	$effect(() => {
		const rows = context.visibleRows;
		untrack(() => props.onVisibleRowsChange?.(rows));
	});

	// Aralık → onRangeChange. Yalnızca bildirim (state yazılmaz): özet hücre değerlerine de bağlı (veri tazelenince değişir),
	// tek bir olay işleyicisinden çağrılamaz. bind:range yok: türetilmiş değeri effect'le prop'a kopyalamak gerekirdi.
	let lastRange: RangeInfo | undefined;
	$effect(() => {
		const info = context.rangeInfo;
		untrack(() => {
			if (info === lastRange) return;
			lastRange = info;
			props.onRangeChange?.(info);
		});
	});

	// Alt bardaki aralık özeti: sayılar uygulamanın diline göre
	const formatNumber = (n: number) => numberFormat(getSelectedLang(), NUMBER_2).format(n);
	// Kısaldığında tam metin title'da
	const rangeSummary = $derived.by(() => {
		const info = context.rangeInfo;
		if (!info) return undefined;
		const parts = [t('dt_range_cells', { count: info.count })];
		if (info.numericCount > 0) parts.push(t('dt_range_sum', { sum: formatNumber(info.sum) }), t('dt_range_avg', { avg: formatNumber(info.average ?? 0) }));
		return parts.join(' · ');
	});

	// Sorgu var ama ilk veri henüz gelmedi (hata da yok): alt bar iskelet gösterir
	const barPending = $derived(!context.loaded && context.query !== undefined && context.query.error === undefined);

	// Parent kullanımı: {tableRef?.states.loading}
	export const states = {
		get loading() {
			return context.query?.loading ?? false;
		},
		get headerRowHeight() {
			return context.headerRowHeight;
		}
	};

	// Kesilmiş hücre metninin tamamı ipucunda. Tek kayıt (hücre başına attachment yok): sanal satırlar kaydırırken geri
	// dönüştürülür, hücre başına attachment her kaydırmada yeniden kurulurdu. Metin fare üzerine gelince okunur.
	const cellTooltip = tooltipDelegate({
		selector: '[data-slc-value]',
		text: (el) => (el.scrollWidth > el.clientWidth ? (el.textContent ?? undefined) : undefined)
	});
</script>

<!-- Varsayılan satırlar: sayfada headerRow/dataRow/footerRow verilmezse kullanılır -->
{#snippet defaultHeaderRow(hr: HeaderRowType<TData>)}
	<HeaderRow {hr}>
		{#snippet headerCell(hc)}
			<HeaderCell {hr} {hc} />
		{/snippet}
	</HeaderRow>
{/snippet}

{#snippet defaultDataRow(dr: DataRowType<TData>)}
	<DataRow {dr}>
		{#snippet dataCell(dc)}
			{#if dc.col.data.type === 'actions'}
				<DataCell {dr} {dc}>
					<div class="flex h-full w-full items-center justify-center gap-1">{@render context.actions?.(dr.row)}</div>
				</DataCell>
			{:else}
				<DataCell {dr} {dc} />
			{/if}
		{/snippet}
	</DataRow>
{/snippet}

{#snippet defaultFooterRow(fr: FooterRowType<TData>)}
	<FooterRow {fr}>
		{#snippet footerCell(fc)}
			<FooterCell {fr} {fc} />
		{/snippet}
	</FooterRow>
{/snippet}

<!--
	Yerleşim:
	[toolbar]
	[tablo .................................................]
	[1–30 / 245 kayıt]      [‹ 1 2 3 … 9 ›]      [30 / sayfa ▾] [Kolonlar ▾] [⚙]
	[statusbar]
	Renkler tema değişkenlerinden gelir (bkz. <style> içindeki --dt-*); açık/koyu temada surface ölçeği kendiliğinden döner.
-->
<div class:slc-table-main={true} class={context.mainClass} data-borders={context.borders} style:width="100%" style:height="100%">
	{@render context.toolbar?.()}
	<div class:slc-table-container={true} class={context.containerClass}>
		<!-- Tablo bildirimi (Kopyalandı, dışa aktarma hatası): sağ üstten aşağı kayarak gelir, birkaç saniye sonra gider (context.notice) -->
		{#if context.notice}
			{@const notice = context.notice}
			{#key notice.id}
				<div class="slc-table-notice" data-tone={notice.tone} role={notice.tone === 'error' ? 'alert' : 'status'} transition:fly={{ y: -12, duration: 180 }}>
					<strong>{notice.title}</strong>
					<span>{notice.text}</span>
				</div>
			{/key}
		{/if}
		{#if !context.query}
			<div class="slc-table-message"><p>{t('dt_not_loaded')}</p></div>
		{:else if context.query?.loading === true}
			<div class="slc-table-message slc-table-message-loading"><p>{t('loading')}</p></div>
		{:else if context.query?.error !== undefined}
			<div class="slc-table-message slc-table-message-error">
				<p>{context.query?.error.message ? t(context.query.error.message, undefined, context.query.error.message) : t('error_generic')}</p>
			</div>
		{:else if context.dataLength === 0}
			<div class="slc-table-message"><p>{t('dt_no_data')}</p></div>
		{/if}
		<div
			role="grid"
			class:slc-table={true}
			bind:this={context.el}
			bind:clientHeight={context.clientHeight}
			{@attach context.watchCurrentChanged}
			{@attach context.trackTableScroll}
			{@attach context.trackInteractions}
			{@attach cellTooltip}
			class={context.tableClass}
			style:grid-template-rows={context.gridTemplateRows}
			style:grid-template-columns={context.gridTemplateColumns}
			style:scroll-padding-block-start="{context.scrollPadding.top}px"
			style:scroll-padding-block-end="{context.scrollPadding.bottom}px"
			style:scroll-padding-inline-start="{context.scrollPadding.left}px"
			style:scroll-padding-inline-end="{context.scrollPadding.right}px"
			tabindex="0"
			aria-activedescendant={context.activeCellId}
			aria-rowcount={context.headerLength + context.dataLength + context.footerLength}
			aria-colcount={context.visibleColumns.length}
		>
			{#if context.headerLength > 0}
				{@render (context.headerRow ?? defaultHeaderRow)({ headerIndex: 0 })}
			{/if}

			{#if context.dataLength > 0}
				<!-- Anahtar kayıt id'si değil yuva: satırlar kaydırırken yeniden kullanılır (bkz. context.virtualData) -->
				{#each context.virtualData as row, virtualIndex (row.key)}
					{@render (context.dataRow ?? defaultDataRow)({
						row: row.data,
						rowVirtualIndex: virtualIndex,
						rowOriginalIndex: row.originalIndex
					})}
				{/each}
			{/if}

			{#if context.dataLength > 0 && context.footerLength > 0}
				{#each context.footers as row, footerIndex (footerIndex)}
					{@render (context.footerRow ?? defaultFooterRow)({
						footerRow: row,
						footerIndex
					})}
				{/each}
			{/if}
		</div>
	</div>

	<!-- İlk veri gelene kadar iskelet: kontroller hep birlikte gelir, yükseklik değişmez (kontroller 2rem, bkz. min-height) -->
	{#if barPending}
		<div class="slc-table-bar" aria-busy="true" aria-label={t('loading')}>
			<div class="slc-table-bar-start"><span class="slc-table-skeleton" style:width="7.5rem" style:height="1rem"></span></div>
			<div class="slc-table-bar-center"><span class="slc-table-skeleton" style:width="16rem"></span></div>
			<div class="slc-table-bar-end">
				<!-- sayfa başına, kolonlar, dışa aktarma (açıksa; düğme 2rem), ayarlar -->
				<span class="slc-table-skeleton" style:width="6.5rem"></span>
				<span class="slc-table-skeleton" style:width="7.25rem"></span>
				{#if context.exportable}
					<span class="slc-table-skeleton" style:width="2rem" data-skeleton="export"></span>
				{/if}
				<span class="slc-table-skeleton" style:width="2.25rem"></span>
			</div>
		</div>
	{:else}
		<div class="slc-table-bar">
			<div class="slc-table-bar-start">
				{#if context.paginable}
					<span class="slc-table-range">{t('dt_range', { from: rangeFrom, to: rangeTo, total: context.totalItems })}</span>
				{/if}
				{#if context.selection.mode === 'multiple' && context.selection.count > 0}
					<span class="slc-table-selected">{t('dt_selected', { count: context.selection.count })}</span>
					<button type="button" class="slc-table-clear" onclick={context.selection.clear}>{t('dt_clear_selection')}</button>
				{/if}
				{#if context.rangeInfo}
					{@const info = context.rangeInfo}
					<!-- En sonda ve bar genişliğine katılmaz (absolute): aralık seçilince bar kaymaz, sığmazsa … ile kısalır -->
					<span class="slc-table-range-info-wrap">
						<span class="slc-table-range-info" aria-live="polite" {@attach tooltip(rangeSummary ?? '')}>
							{t('dt_range_cells', { count: info.count })}
							{#if info.numericCount > 0}
								· {t('dt_range_sum', { sum: formatNumber(info.sum) })} · {t('dt_range_avg', { avg: formatNumber(info.average ?? 0) })}
							{/if}
						</span>
					</span>
				{/if}
			</div>
			<div class="slc-table-bar-center">
				{#if context.paginable && context.totalPages > 1}
					<Pagination
						page={context.page}
						perPage={context.perPage}
						totalPages={context.totalPages}
						disabled={context.busy}
						onChange={(data) => context.list.paginate(data)}
					/>
				{/if}
			</div>
			<div class="slc-table-bar-end">
				<!-- Kayıt sayısı en küçük seçenek kadar ya da azsa her seçenek aynı sonucu verir: seçici gizlenir -->
				{#if context.paginable && context.totalItems > PER_PAGE_OPTIONS[0]}
					<PerPage perPage={context.perPage} disabled={context.busy} onChange={(perPage) => context.list.paginate({ page: 1, perPage })} />
				{/if}
				<ColumnToggler />
				{#if context.exportable}
					<ExportButton />
				{/if}
				{#if context.settings}
					<TableSettings />
				{/if}
			</div>
		</div>
	{/if}

	{@render context.statusbar?.()}

	<!-- Sağ tık menüsü (contextMenu snippet'i verildiyse): popover, temanın --dt-* değişkenlerini buradan alır -->
	<ContextMenu />
</div>

<style>
	/* ---------------------------------------------------------------------------
	   Tema: tablonun tüm renkleri buradan gelir. Alt bileşenler (HeaderCell, DataCell...)
	   yalnızca bu değişkenleri kullanır. Sayfa düzeyinde ezmek için (iç adlar --_dt-*, dış adlar --dt-*):
	   <dt.DataTable --dt-header-bg="var(--accent-soft)" ... />
	--------------------------------------------------------------------------- */
	.slc-table-main {
		--_dt-bg: var(--dt-bg, var(--bg-card));
		--_dt-text: var(--dt-text, var(--fg));
		--_dt-muted: var(--dt-muted, var(--fg-subtle));
		--_dt-header-bg: var(--dt-header-bg, var(--bg-muted));
		/* araç/durum çubuğu: tablo zemininden bir tık ayrışır */
		--_dt-bar-bg: var(--dt-bar-bg, color-mix(in oklab, var(--_dt-bg), var(--fg) 2%));
		--_dt-header-text: var(--dt-header-text, var(--fg-muted));
		--_dt-header-hover: var(--dt-header-hover, color-mix(in oklab, var(--_dt-header-bg), var(--fg) 8%));
		/* hover nötr (gri): aktif satırın vurgu tonuyla karışmaz */
		--_dt-row-hover: var(--dt-row-hover, color-mix(in oklab, var(--fg) 5%, var(--_dt-bg)));
		--_dt-row-active: var(--dt-row-active, color-mix(in oklab, var(--accent) 11%, var(--_dt-bg)));
		--_dt-row-selected: var(--dt-row-selected, color-mix(in oklab, var(--accent) 15%, var(--_dt-bg)));
		--_dt-range: var(--dt-range, color-mix(in oklab, var(--accent) 26%, var(--_dt-bg)));
		--_dt-border: var(--dt-border, var(--line));
		--_dt-border-strong: var(--dt-border-strong, var(--line-strong));
		/* freeze sınırı: koyu temada gölge görünmediği için ayrımı 2px çizgi sağlar */
		--_dt-freeze-line: 2px solid var(--dt-freeze-border, color-mix(in oklab, var(--fg) 30%, var(--_dt-bg)));
		--_dt-accent: var(--dt-accent, var(--accent));
		/* gölge: surface ölçeği koyu temada döndüğü için siyah üzerinden */
		--_dt-shadow: var(--dt-shadow, color-mix(in oklab, var(--palette-black) 18%, transparent));
		--_dt-freeze-shadow-left: 6px 0 8px -4px var(--_dt-shadow);
		--_dt-freeze-shadow-right: -6px 0 8px -4px var(--_dt-shadow);
		/* hücre çizgileri: borders prop'una göre (aşağıdaki [data-borders] kuralları) */
		--_dt-line: 1px solid var(--_dt-border);
		--_dt-row-line: var(--_dt-line);
		--_dt-col-line: none;
		/* çizgi kalınlıkları: hücre editörü hücrenin çizgileri dahil tüm kutusunu kaplar (CellInput) */
		--_dt-row-line-w: 1px;
		--_dt-col-line-w: 0px;

		display: flex;
		flex-direction: column;
		overflow: hidden;
		contain: inline-size;
		color: var(--_dt-text);
		background-color: var(--_dt-bg);
		font-size: 0.875rem; /* 14px */
	}
	.slc-table-main[data-borders='none'] {
		--_dt-row-line: none;
		--_dt-row-line-w: 0px;
	}
	.slc-table-main[data-borders='vertical'] {
		--_dt-row-line: none;
		--_dt-row-line-w: 0px;
		--_dt-col-line: var(--_dt-line);
		--_dt-col-line-w: 1px;
	}
	.slc-table-main[data-borders='both'] {
		--_dt-col-line: var(--_dt-line);
		--_dt-col-line-w: 1px;
	}
	.slc-table-container {
		flex: 1 1 0%;
		overflow: hidden;
		contain: inline-size;
		block-size: 100%;
		position: relative;
	}
	.slc-table-notice {
		position: absolute;
		top: 0.5rem;
		right: 0.75rem;
		z-index: 20;
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		max-width: min(22rem, calc(100% - 1.5rem));
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--_dt-border-strong);
		border-left: 3px solid var(--_dt-accent);
		border-radius: 0.375rem;
		background-color: var(--_dt-bg);
		box-shadow: 0 6px 16px -6px var(--_dt-shadow);
		font-size: 0.8125rem;
		pointer-events: none;
	}
	.slc-table-notice[data-tone='warning'] {
		border-left-color: var(--warning);
	}
	.slc-table-notice[data-tone='error'] {
		border-left-color: var(--danger);
	}
	/******************************************************/
	.slc-table {
		display: grid;
		block-size: 100%;
		contain: content;
		content-visibility: auto;
		box-sizing: border-box;
		overflow: auto;
		overscroll-behavior: none;
		background-color: var(--_dt-bg);
	}
	/* Odak grid'de; görünür odak aktif hücrenin çerçevesi (DataCell). Klavyeyle gelişte ilk hücre aktif olur; grid'in kendi
	   çerçevesi yalnızca aktif hücre olamayan (boş) tabloda. */
	.slc-table:focus {
		outline: none;
	}
	.slc-table:focus-visible:not([aria-activedescendant]) {
		outline: 2px solid var(--_dt-accent);
		outline-offset: -2px;
	}
	.slc-table:before {
		content: '';
		grid-column: 1 / -1;
		grid-row: 1 / -1;
	}
	/******************************************************/
	.slc-table-message {
		display: flex;
		position: absolute;
		inset: 0;
		align-items: center;
		justify-content: center;
		pointer-events: none;
		z-index: 5;
		color: var(--_dt-muted);
	}
	/* Kart: koyu temada gölge görünmediği için kenarlık + başlık rengi ile ayrışır */
	.slc-table-message p {
		padding: 0.5rem 1rem;
		border: 1px solid var(--_dt-border-strong);
		border-radius: 0.5rem;
		background-color: var(--_dt-header-bg);
		color: var(--_dt-header-text);
		box-shadow: 0 4px 14px -4px var(--_dt-shadow);
	}
	/* Yüklenirken eski veri soluk görünür, mesaj üstte durur */
	.slc-table-message-loading {
		background-color: color-mix(in oklab, var(--_dt-bg) 55%, transparent);
	}
	.slc-table-message-error p {
		border-color: var(--danger-line);
		color: var(--danger-text);
	}
	/******************************************************/
	.slc-table-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		padding: 0.375rem 0.75rem;
		border-top: 1px solid var(--_dt-border);
		background-color: var(--_dt-bar-bg);
	}
	.slc-table-bar > div {
		min-height: 2rem; /* kontrol yüksekliği: iskelet ↔ kontroller geçişinde bar zıplamaz */
	}
	.slc-table-skeleton {
		display: inline-block;
		height: 2rem;
		border-radius: 0.375rem;
		background-color: var(--_dt-header-bg);
		animation: slc-table-pulse 1.2s ease-in-out infinite;
	}
	@keyframes slc-table-pulse {
		50% {
			opacity: 0.45;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.slc-table-skeleton {
			animation: none;
		}
	}
	.slc-table-bar-start,
	.slc-table-bar-end {
		display: flex;
		flex: 1 1 0%;
		align-items: center;
		gap: 0.5rem;
		min-width: max-content;
	}
	.slc-table-bar-end {
		justify-content: flex-end;
	}
	.slc-table-bar-center {
		display: flex;
		justify-content: center;
	}
	.slc-table-range {
		color: var(--_dt-muted);
		white-space: nowrap;
	}
	/* Satır üzerine gelince tüm hücreler (sticky olanlar dahil) vurgulanır */
	:global(.slc-table [data-slc-table-datarow]:hover [data-slc-table-datacell]) {
		background-color: var(--_dt-row-hover) !important;
	}
	/* Aktif satır (aktif hücrenin satırı): işlem yapılan satır gözle izlenir. Seçili satır ve aralık bunun üzerinde. */
	:global(.slc-table [data-slc-table-datacell][data-active-row]) {
		background-color: var(--_dt-row-active) !important;
	}
	/* Seçili satır: sticky hücreler altını örtmeye devam etsin diye opak karışım */
	:global(.slc-table [data-slc-table-datacell][data-selected]) {
		background-color: var(--_dt-row-selected) !important;
	}
	:global(.slc-table [data-slc-table-datarow]:hover [data-slc-table-datacell][data-selected]:not([data-in-range])) {
		background-color: color-mix(in oklab, var(--_dt-accent) 22%, var(--_dt-bg)) !important;
	}
	/* Hücre aralığı (Shift/sürükleme): seçili satır ve hover'ın üzerinde (aynı özgüllük, sonra tanımlı) */
	:global(.slc-table [data-slc-table-datarow] [data-slc-table-datacell][data-in-range]) {
		background-color: var(--_dt-range) !important;
	}
	.slc-table-range-info-wrap {
		position: relative;
		flex: 1 1 0%;
		min-width: 0;
		align-self: stretch;
	}
	/* Blok kutu: flex kutusundaki çıplak metne text-overflow uygulanmaz (… çıkmazdı) */
	.slc-table-range-info {
		position: absolute;
		inset: 0;
		display: block;
		line-height: 2rem; /* bar yüksekliği (min-height 2rem): dikeyde ortalı */
		color: var(--_dt-text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		font-variant-numeric: tabular-nums;
	}
	.slc-table-selected {
		font-weight: 600;
		color: var(--_dt-accent);
		white-space: nowrap;
	}
	.slc-table-clear {
		color: var(--_dt-muted);
		text-decoration: underline;
		cursor: pointer;
	}
	.slc-table-clear:hover {
		color: var(--_dt-text);
	}
</style>
