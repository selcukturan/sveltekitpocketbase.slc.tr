<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
</script>

<!-- Ağaç Örneği (Geliştirme): dört seviye iç içe grubun sayfaları (migration 1757107394_initial_acl). Her adresin kendi +page.svelte'si
     var (menüdeki her adres gerçek bir sayfa olmalı; acl-data.spec ve kaynak ekranı denetler); hepsi bunu çizer. Başlık ve
     bölüm dizini menüden. -->
<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<p class="text-fg-muted mx-auto w-5xl max-w-full px-4 pt-4 text-sm sm:px-6 sm:pt-6">{t('dev_tree_desc')}</p>
		<Page.Main.Index />
	</Page.Main>
</Page>
