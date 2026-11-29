<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { Page } from '#lib/components/templates/index.js';
	import { Icon, icons, type IconKey } from '#lib/components/icons/index.js';
	import { Text } from '#lib/components/ui/inputs/index.js';
	import { getToaster } from '#lib/components/ui/toast/index.js';

	// Uygulamadaki ikonlar (icons.svelte.ts; Lucide). Tıklanınca kullanım satırı panoya kopyalanır.
	const toaster = getToaster('app-toaster');
	const ALL = Object.keys(icons) as IconKey[];
	let search = $state('');
	const visible = $derived(ALL.filter((name) => name.includes(search.trim().toLowerCase())));

	async function copy(name: IconKey) {
		await navigator.clipboard.writeText(`<Icon name="${name}" />`);
		toaster.success(t('dev_icons_copied'), `<Icon name="${name}" />`);
	}
</script>

<Page>
	<Page.Header><Page.Header.Title /></Page.Header>
	<Page.Main>
		<Page.Main.Panel>
			<div class="mx-auto flex w-5xl max-w-full flex-col gap-4 p-4 sm:p-6">
				<p class="text-fg-muted text-sm">{t('dev_icons_desc', { count: ALL.length })}</p>
				<Text bind:value={search} placeholder={t('dev_icons_search')} aria-label={t('dev_icons_search')} class="max-w-sm" />
				<ul class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
					{#each visible as name (name)}
						<li>
							<button
								type="button"
								class="slc-card hover:border-accent-line flex w-full cursor-pointer flex-col items-center gap-2 p-3 transition-colors"
								onclick={() => copy(name)}
							>
								<Icon {name} size={24} />
								<span class="text-fg-muted text-xs break-all">{name}</span>
							</button>
						</li>
					{:else}
						<li class="text-fg-subtle col-span-full text-sm">{t('dev_icons_none')}</li>
					{/each}
				</ul>
			</div>
		</Page.Main.Panel>
	</Page.Main>
</Page>
