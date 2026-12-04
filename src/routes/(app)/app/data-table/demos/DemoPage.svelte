<script lang="ts">
	import type { Snippet } from 'svelte';
	import { t } from '#lib/app/localization/index.js';
	import { GITHUB_URL } from '#lib/app/features.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Icon } from '#lib/components/icons/index.js';
	import SeedButton from '../SeedButton.svelte';

	// Veri Tablosu demolarının ortak çerçevesi: başlık (menüden) ve açıklama, belgedeki bölümün bağlantısı, demo verisi
	// düğmesi (yalnızca izni olanlar), isteğe bağlı araç çubuğu (filtreler) ve tablonun altında bilgi alanı.
	type Props = {
		description: string; // çeviri anahtarı
		doc: string; // docs/d01_datatable belgesindeki başlığın bağlantısı (GitHub biçimi, # olmadan)
		list: { refresh: () => unknown };
		tools?: Snippet; // başlığın altındaki araç çubuğu (ör. FilterBar)
		info?: Snippet; // tablonun altındaki bilgi alanı (ör. olay günlüğü)
		children: Snippet; // tablo
	};

	let { description, doc, list, tools, info, children }: Props = $props();

	const DOC_URL = `${GITHUB_URL}/blob/main/docs/d01_datatable_2026-11-26.md`;
</script>

<Page>
	<Page.Header>
		<Page.Header.Title description={t(description)}>
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- dış bağlantı (GitHub) -->
			<a href="{DOC_URL}#{doc}" target="_blank" rel="noopener noreferrer" class="slc-btn-ghost h-9 px-3">
				<Icon name="file_symlink" size={16} />
				{t('dt_demo_doc')}
			</a>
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
