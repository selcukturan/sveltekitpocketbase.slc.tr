<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import SeedButton from '../SeedButton.svelte';

	// Veri Tablosu demolarının ortak çerçevesi: başlık (menüden) ve açıklama, Belge ve Kod bağlantıları (app/docs.ts), demo verisi
	// düğmesi (yalnızca izni olanlar), isteğe bağlı araç çubuğu (filtreler) ve tablonun altında bilgi alanı.
	type Props = {
		description: string; // çeviri anahtarı
		list: { refresh: () => unknown };
		tools?: Snippet; // başlığın altındaki araç çubuğu (ör. FilterBar)
		info?: Snippet; // tablonun altındaki bilgi alanı (ör. olay günlüğü)
		children: Snippet; // tablo
	};

	let { description, list, tools, info, children }: Props = $props();
</script>

<Page>
	<Page.Header>
		<Page.Header.Title description={t(description)}>
			<SeedButton {list} />
		</Page.Header.Title>
	</Page.Header>
	{#if tools}
		<Page.Header>
			<Page.Header.Table>{@render tools()}</Page.Header.Table>
		</Page.Header>
	{/if}
	<Page.Main>
		<Page.Main.Table>{@render children()}</Page.Main.Table>
	</Page.Main>
	{#if info}
		<Page.Footer class="flex-wrap">{@render info()}</Page.Footer>
	{/if}
</Page>
