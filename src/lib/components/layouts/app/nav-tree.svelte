<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve -- href'ler menü verisinden gelen uygulama içi tam yollar */
	import { t } from '#lib/app/localization/index.js';
	import { Icon } from '#lib/components/icons/index.js';
	import { menuTitle, type AppMenuNode } from '#lib/app/menu/menu.js';

	// Aktif modülün menü ağacı (sidebar). Gruplar açılır/kapanır düğmedir (aria-expanded), yapraklar bağlantıdır.
	// Site gezinmesi için WAI'nin önerdiği "disclosure" kalıbı: iç içe <ul>, role="tree" yok.
	type Props = {
		module: AppMenuNode;
		activeIds: ReadonlySet<string>; // kökten aktif sayfaya kadar olan düğümler
		activeId: string | undefined; // aktif sayfanın düğümü (aria-current)
		expanded: ReadonlyMap<string, boolean>; // kullanıcının açıp kapattığı gruplar (seçmediyse varsayılan)
		onToggle: (id: string, open: boolean) => void; // grup açıldı/kapandı (tercih kaydedilir: global.setExpanded)
		heading?: boolean; // modül adını başlık olarak göster (mobil drawer kendi başlığını çizer)
	};
	let { module, activeIds, activeId, expanded, onToggle, heading = true }: Props = $props();

	// Kullanıcı seçmediyse: ilk seviye gruplar ve aktif sayfanın bulunduğu gruplar açık
	const isOpen = (node: AppMenuNode, depth: number) => expanded.get(node.id) ?? (depth === 0 || activeIds.has(node.id));
	const toggle = (node: AppMenuNode, depth: number) => onToggle(node.id, !isOpen(node, depth));
</script>

{#snippet branch(nodes: AppMenuNode[], depth: number)}
	<ul class="flex flex-col" class:slc-nav-nested={depth > 1}>
		{#each nodes as node (node.id)}
			<li>
				{#if node.children.length > 0}
					{@const open = isOpen(node, depth)}
					{#if depth === 0}
						<!-- Modülün altındaki grup: bölüm başlığı (kalın, ok sağda) -->
						<button
							type="button"
							aria-expanded={open}
							onclick={() => toggle(node, depth)}
							class="text-fg hover:bg-hover mt-4 flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[13px] font-semibold select-none"
						>
							<span class="min-w-0 flex-1 truncate">{menuTitle(node)}</span>
							<Icon name="chevron_right" size={16} class="text-fg-subtle shrink-0 transition-transform {open ? 'rotate-90' : ''}" />
						</button>
					{:else}
						<!-- İç içe grup: menü öğesi gibi (bağlantılarla aynı yükseklik ve hiza); ok solda, ikon sütununda. Alt öğeleri
						     girintili, sol çizgi okun hizasında (.slc-nav-nested). -->
						<button
							type="button"
							aria-expanded={open}
							onclick={() => toggle(node, depth)}
							class="text-fg hover:bg-hover my-px flex min-h-9 w-full cursor-pointer items-center gap-x-2.5 rounded-md px-2.5 py-1 text-left text-sm font-medium select-none"
						>
							<span class="inline-flex size-[18px] shrink-0 items-center justify-center" aria-hidden="true">
								<Icon name="chevron_right" size={16} class="text-fg-subtle transition-transform {open ? 'rotate-90' : ''}" />
							</span>
							<span class="min-w-0 flex-1 truncate">{menuTitle(node)}</span>
						</button>
					{/if}
					{#if open}
						{@render branch(node.children, depth + 1)}
					{/if}
				{:else if node.href}
					<a
						href={node.href}
						aria-current={node.id === activeId ? 'page' : undefined}
						class="my-px flex min-h-9 w-full min-w-0 items-center gap-x-2.5 rounded-md px-2.5 py-1 text-sm no-underline select-none {node.id === activeId
							? 'slc-nav-current font-medium'
							: 'text-fg-muted hover:bg-hover hover:text-fg'}"
					>
						{#if node.icon}<Icon name={node.icon} size={18} class="shrink-0 opacity-80" />{/if}
						<span class="truncate">{menuTitle(node)}</span>
					</a>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<nav aria-label={menuTitle(module)} class="flex h-full w-full flex-col overflow-hidden">
	{#if heading}
		<h2 class="text-fg-subtle px-5 pt-4 text-[11px] font-semibold tracking-wider uppercase">{menuTitle(module)}</h2>
	{/if}
	<!-- pt-1: ilk öğenin odak halkası kaydırma kabının tepesinde kesilmesin -->
	<div class="flex-1 overflow-x-hidden overflow-y-auto px-3 pt-1 pb-4">
		{@render branch(module.children, 0)}
	</div>
</nav>

<style>
	/* İç içe grubun alt öğeleri: girinti ve sol çizgi (hangi gruba ait olduğu görünsün). Çizgi grubun okunun ortasında
	   (öğe iç boşluğu 0.625rem + ok sütununun yarısı 9px); her seviye bir öncekinin okunun altından başlar. Bölüm
	   başlığının (modülün altındaki grup) öğeleri başlığın altında hizalı, girintisiz. */
	.slc-nav-nested {
		margin-left: calc(0.625rem + 8.5px);
		padding-left: 0.25rem;
		border-left: 1px solid var(--line-strong);
	}
</style>
