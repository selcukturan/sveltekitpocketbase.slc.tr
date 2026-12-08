<script lang="ts">
	import { page } from '$app/state';
	import { t, getSelectedLang } from '#lib/app/localization/index.js';
	import { pageLinks } from '#lib/app/docs.js';
	import { Icon } from '#lib/components/icons/index.js';

	// Sayfanın GitHub'daki belgesi (seçili dilde) ve kodu (sayfanın klasörü); eşleme app/docs.ts. Page.Header.Title
	// kendiliğinden gösterir; başlığı olmayan sayfalar (ör. araç çubuklu tablo sayfası) eylemlerine ekler.
	const links = $derived(pageLinks(page.route.id, getSelectedLang()));
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- dış bağlantılar (GitHub) -->
{#if links}
	{#if links.doc}
		<a href={links.doc} target="_blank" rel="noopener noreferrer" class="slc-btn-ghost h-9 px-3">
			<Icon name="file_symlink" size={16} />
			{t('page_doc')}
		</a>
	{/if}
	<a href={links.code} target="_blank" rel="noopener noreferrer" class="slc-btn-ghost h-9 px-3">
		<Icon name="square_code" size={16} />
		{t('page_code')}
	</a>
{/if}
