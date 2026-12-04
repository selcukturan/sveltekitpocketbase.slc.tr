<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Render'ın tam kontrolü: başlık, veri ve footer satırları açıkça yazılmış (snippet'ler). Snippet'ler verilmeseydi
	// tablo aynı şeyi kendisi çizerdi: <dt.DataTable {list} {columns} {footers} />. Davranışlar (gezinme, seçim, aralık,
	// sıralama, genişletme) hücre bileşenlerinde kalır; snippet yalnızca ne gösterileceğine karar verir.
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>({
		override: { select_optional_multiple: { hidden: true } } // gizli: "Kolonlar" menüsünden açılır
	});
	const footers: dt.Footer<Item>[] = [{ text_optional: 'dt_footer_sum', number_optional: 'sum(2)', date_optional: 'count()' }];

	let visibleRows = $state<dt.VisibleRows>();
</script>

<DemoPage description="dt_demo_snippets_desc" doc="renderın-tam-kontrolü-snippetler" {list}>
	<dt.DataTable {list} {columns} {footers} persist="dt-demo-snippets" onVisibleRowsChange={(rows) => (visibleRows = rows)}>
		{#snippet headerRow(hr)}
			<dt.HeaderRow {hr}>
				{#snippet headerCell(hc)}
					<!-- Etiket çevrilir; çeviri yoksa etiketin kendisi görünür. Sayı kolonuna birim eklenir. -->
					{@const label = String(hc.label ?? hc.col.data.field)}
					<dt.HeaderCell {hr} {hc}>
						{t(label, undefined, label)}{#if hc.col.data.field === 'number_optional'}&nbsp;<small>(₺)</small>{/if}
					</dt.HeaderCell>
				{/snippet}
			</dt.HeaderRow>
		{/snippet}

		{#snippet dataRow(dr)}
			<dt.DataRow {dr}>
				{#snippet dataCell(dc)}
					{#if dc.col.data.field === 'select_optional_single' && dc.value}
						<!-- Özel içerik: rozet -->
						<dt.DataCell {dr} {dc}>
							<span class="bg-accent-soft text-accent-text rounded px-2 py-0.5 text-xs font-medium">{dc.value}</span>
						</dt.DataCell>
					{:else if dc.col.data.field === 'number_optional'}
						<!-- Biçim korunsun diye Value; negatif sayı kırmızı -->
						<dt.DataCell {dr} {dc} class={Number(dc.value) < 0 ? 'text-danger-text' : undefined}>
							<dt.Value value={dc.value} type="number" />
						</dt.DataCell>
					{:else}
						<dt.DataCell {dr} {dc} />
					{/if}
				{/snippet}
			</dt.DataRow>
		{/snippet}

		{#snippet footerRow(fr)}
			<dt.FooterRow {fr}>
				{#snippet footerCell(fc)}
					<!-- İçerik verilmez: sum(2), count() kısayollarını FooterCell hesaplar -->
					<dt.FooterCell {fr} {fc} />
				{/snippet}
			</dt.FooterRow>
		{/snippet}

		{#snippet statusbar()}
			{#if visibleRows && visibleRows.total > 0}
				<p class="text-fg-subtle px-3 py-1 text-xs">{t('dt_visible_rows', { from: visibleRows.first + 1, to: visibleRows.last + 1, total: visibleRows.total })}</p>
			{/if}
		{/snippet}
	</dt.DataTable>
</DemoPage>
