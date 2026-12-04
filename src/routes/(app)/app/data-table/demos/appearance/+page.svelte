<script lang="ts">
	import * as dt from '#lib/components/ui/datatable/index.js';
	import DemoPage from '../DemoPage.svelte';
	import { TABLE } from '../../crud/simple/page.shared';
	import { getList } from '../../crud/simple/page.remote';

	// Görünüm: başlangıç değerleri prop'larla (freezeLeft/Right görünür kolonlara göre sayar, borders, density), satıra
	// koşullu class (rowClass), renkler tema değişkenleriyle (--dt-*). Kullanıcı alt bardaki ayarlar düğmesinden ve
	// "Kolonlar" menüsünden değiştirir, başlık kenarından genişletir; persist anahtarıyla localStorage'da saklanır
	// (anahtar uygulamada tekil olmalı). "Varsayılana dön" kaydı siler. Başlık zemini opak olmalı: satırlar altından kayar.
	const list = dt.createList(getList, TABLE.listParamsSchema);

	type Item = Awaited<ReturnType<typeof getList>>['items'][number];
	const columns = TABLE.columnsFor<Item>();
</script>

<DemoPage description="dt_demo_appearance_desc" doc="görünüm-ve-kullanıcı-ayarları" {list}>
	<dt.DataTable
		{list}
		{columns}
		freezeLeft={2}
		freezeRight={1}
		borders="both"
		density="normal"
		persist="dt-demo-appearance"
		rowClass={(row) => (Number(row.number_optional) < 0 ? 'text-danger-text' : undefined)}
		--dt-header-bg="color-mix(in oklab, var(--accent) 14%, var(--bg-card))"
		--dt-header-text="var(--accent-text)"
	/>
</DemoPage>
