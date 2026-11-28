<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Pagination } from '#lib/components/base/pagination/index.js';

	// Basit sayfalama (base/pagination): toplam öğe, sayfa boyutu ve geçerli sayfa (bind)
	const items = Array.from({ length: 50 }, (_, i) => i + 1);
	const pageSize = 5;
	let currentPage = $state(1);
	const visible = $derived(items.slice((currentPage - 1) * pageSize, currentPage * pageSize));
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-2xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_pagination_desc')}</p>
				<div class="slc-card flex flex-col gap-4 p-4">
					<ul class="divide-line divide-y text-sm">
						{#each visible as n (n)}
							<li class="py-2">{t('dev_pagination_item', { n })}</li>
						{/each}
					</ul>
					<Pagination totalItems={items.length} {pageSize} bind:currentPage />
					<p class="text-fg-muted text-sm">{t('dev_pagination_current', { page: currentPage })}</p>
				</div>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
