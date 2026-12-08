<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { t } from '#lib/app/localization/index.js';
	import { AppSidebar, AppHeader, NavTree, MobileNav, Forbidden, Breadcrumb, CommandPalette, type Crumb } from '..';
	import { menuEntries } from '#lib/app/menu/search.js';
	import type { AppLayoutPropsType } from '../types';
	import { getGlobalContext, TREE_MIN, TREE_MAX, TREE_DEFAULT } from '#lib/app/global.svelte.js';
	import { buildAppMenu, menuTitle } from '#lib/app/menu/menu.js';
	import { findActivePath, firstHref } from '#lib/app/menu/tree.js';
	import { canAccessPage, resourceTrail } from '#lib/app/acl/access.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';
	import { SplitPane } from '#lib/components/base/split-pane/index.js';
	import { Icon } from '#lib/components/icons/index.js';
	import { tooltip } from '#lib/attachments/index.js';
	import { cycleRegions, focusContent, onWindowFocus, clearHandoff } from '../regions.js';

	// Uygulama iskeleti: üst çubuk · modül rayı (menü kökleri) · aktif modülün menü ağacı · içerik (<main>).
	// Menü veritabanından gelir (getMyAccess → buildAppMenu): yalnızca erişilebilen sayfalar; modüllerin ayrı layout
	// dosyası yoktur. Alt menüsü olmayan modülde (ör. ana sayfa) ağaç yoktur, içerik tüm alanı alır.
	// Sayfa koruması: adres bir kaynakla eşleşmiyorsa ya da erişim izni yoksa sayfanın yerine 403 görünümü çizilir
	// (sayfa kurulmaz). Asıl koruma remote fonksiyonlardadır (requirePermission).
	//
	// Ekran boyutuna göre (global.screen):
	// - masaüstü (≥ 1024): ray + ağaç split pane'de (genişlik sürüklenir/klavyeyle değişir, daraltılabilir, kaydedilir)
	// - tablet (640–1023): ray + ağaç içeriğin üstünde açılan panel (varsayılan kapalı; sayfaya gidince, Esc ya da dışarı
	//   tıklayınca kapanır)
	// - mobil (< 640): ray gizli; üst çubuktaki menü düğmesi drawer'ı açar (modüller + ağaç)
	// İçerik her boyutta aynı yerde durur (split pane'in sağ bölmesi): pencere boyutu değişince sayfa yeniden kurulmaz.
	let { children, class: classes, ...attributes }: AppLayoutPropsType = $props();

	const global = getGlobalContext();

	// Tablet: ağaç paneli
	let tabletOpen = $state(false);
	const tabletLabel = $derived(tabletOpen ? t('hide_menu') : t('show_menu'));

	// Pencereler durumla açılır (bileşen örneği async modda ilk yüklemede geç atanır; bkz. command-palette.svelte)
	let mobileNavOpen = $state(false);
	let searchOpen = $state(false);

	afterNavigate((nav) => {
		tabletOpen = false;
		// Sayfa değişince odak içeriğe (Tab içerikten başlar; her gezinmede üst çubuk ve menüden yeniden geçilmez). Menüden
		// klavyeyle gidince bağlantı yerinde kaldığı için SvelteKit odağı sıfırlamaz: odak içerik dışındaysa (ray, ağaç,
		// üst çubuk, body) taşınır. İlk yükleme, aynı sayfada adres değişimi (drawer #cmd=…, filtre), içerikte kalan odak
		// ve açık modal pencere dokunulmaz.
		if (nav.type === 'enter' || !nav.from || !nav.to || nav.from.url.pathname === nav.to.url.pathname) return;
		if (!document.activeElement?.closest('[data-slc-region="content"]')) focusContent();
	});
	global.openSearch = () => (searchOpen = true);

	// Masaüstü: ağaç daraltılmış (kendi düğmesiyle ya da üst çubuktaki odak moduyla)
	const collapsed = $derived(global.hideSidebar || global.hidePageSidebar);
	const desktopTree = $derived(global.screen === 'desktop' && !collapsed);

	const toggleLabel = $derived(global.hidePageSidebar ? t('show_menu') : t('hide_menu'));

	// Yetki (await bağlam gerektiren çağrılardan sonra: getContext, afterNavigate await'ten sonra çalışmaz)
	await getMyAccess();
	// İlk yükleme bir kez beklenir; tazelemeler senkron .current ile okunur ($derived(await …) her tazelemede async iş
	// başlatıyor, aynı yanıtla gelen tablo güncellemesi sıra karışınca kayboluyordu; bkz. docs/tr/d02_layout.md).
	const acl = $derived(getMyAccess().current ?? { resources: [], access: {} });
	const menu = $derived(buildAppMenu(acl.resources, acl.access));
	const allowed = $derived(canAccessPage(acl.resources, acl.access, page.url.pathname));

	// Konum çubuğu: sayfanın kaynağından köke. Modül → ilk erişilebilir sayfası (menüde yoksa bağlantısız), grup düz metin,
	// diğer sayfalar kendi adresi; son öğe bulunulan sayfa.
	// Menüde arama (Ctrl+K): kullanıcının menüsündeki sayfalar
	const searchEntries = $derived(menuEntries(menu, menuTitle));

	const crumbs = $derived(
		resourceTrail(acl.resources, page.url.pathname).map((r): Crumb => {
			const module = r.kind === 'module' ? menu.find((m) => m.id === r.key) : undefined;
			return { key: r.key, title: menuTitle({ id: r.key, title: r.label }), href: module ? firstHref(module) : r.kind === 'page' ? r.href : undefined };
		})
	);

	// Adrese karşılık gelen yol: [modül, …, sayfa]. Modül rayda, yol ağaçta işaretlenir.
	const activePath = $derived(findActivePath(menu, page.url.pathname));
	const module = $derived(activePath[0]);
	const activeIds = $derived(new Set(activePath.map((node) => node.id)));
	const activeId = $derived(activePath.at(-1)?.id);
	const hasTree = $derived(module !== undefined && module.children.length > 0);
</script>

<svelte:window
	// Tarayıcı çubuğundan F6 ile dönüş: ilk bölgeye (bkz. regions.ts); fareyle dönüş devri iptal eder
	onfocus={onWindowFocus}
	onpointerdowncapture={clearHandoff}
	onkeydown={(e) => {
		if (tabletOpen && e.key === 'Escape') tabletOpen = false;
		// F6 / Shift+F6: bölgeler arası (üst çubuk, ray, menü ağacı, içerik); son bölgeden sonra tarayıcıya bırakılır
		if (e.key !== 'F6') clearHandoff();
		if (cycleRegions(e)) return;
		// Ctrl+K / ⌘K: menüde arama (tarayıcının kendi Ctrl+K'sı yerine)
		if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
			e.preventDefault();
			searchOpen = true;
		}
	}}
/>

{#snippet tree()}
	{#if module}
		<NavTree {module} {activeIds} {activeId} expanded={global.menuExpanded} onToggle={global.setExpanded} />
	{/if}
{/snippet}

{#snippet content()}
	<!-- İçerik yüzeyi: konum çubuğu, sayfa başlığı ve içerik aynı zeminde (bg-canvas); çerçeve (üst çubuk, ray, ağaç)
	     bg-chrome. Gezinme ile içerik iki ayrı yüzey olarak okunur. -->
	<div class="bg-canvas flex h-full w-full flex-col overflow-hidden">
		<Breadcrumb items={crumbs} />
		<!-- tabindex -1: "İçeriğe geç" ve sayfa değişiminde odak buraya (halkasız); F6 bölgesi -->
		<main id="slc-main" tabindex="-1" data-slc-region="content" class="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden outline-none">
			{#if allowed}
				{@render children?.()}
			{:else}
				<Forbidden />
			{/if}
		</main>
	</div>
{/snippet}

<div class="{classes} slc-app-shell flex h-dvh w-full flex-col overflow-hidden" {...attributes}>
	<!-- İlk Tab: içeriğe geç (yalnızca odaktayken görünür). href yerine odak: adres (#) drawer için kullanılıyor -->
	<a
		href="#slc-main"
		class="slc-btn-primary slc-skip-link"
		onclick={(e) => {
			e.preventDefault();
			focusContent();
		}}
	>
		{t('skip_to_content')}
	</a>
	<AppHeader data-slc-region="header" onMenu={() => (mobileNavOpen = true)} onSearch={() => (searchOpen = true)} />
	<div class="flex flex-1 flex-row overflow-hidden">
		<div class="{global.hideSidebar || global.screen === 'mobile' ? 'hidden' : 'block'} bg-chrome overflow-hidden border-r" data-slc-region="rail">
			<AppSidebar modules={menu} activeId={module?.id} />
		</div>
		<div class="relative flex-1 overflow-hidden">
			{#if hasTree}
				<SplitPane
					id="main"
					type="horizontal"
					class="slc-app-page-layout"
					min={desktopTree ? `${TREE_MIN}px` : '0%'}
					max={`${TREE_MAX}px`}
					pos={desktopTree ? `${global.treeWidth}px` : '0%'}
					resetPos={`${TREE_DEFAULT}px`}
					dividerLabel={t('menu_resize')}
					onchange={(position) => global.setTreeWidth(parseInt(position, 10))}
				>
					{#snippet slotA()}
						<div class="bg-chrome text-fg-muted h-full w-full overflow-hidden border-r" data-slc-region="tree">
							{#if global.screen === 'desktop'}
								<button
									type="button"
									onclick={global.toggleTree}
									style:display={global.hideSidebar ? 'none' : 'inline-flex'}
									class="slc-tree-toggle"
									class:pl-2={global.hidePageSidebar}
									style:left="var(--pos)"
									aria-label={toggleLabel}
									aria-expanded={!global.hidePageSidebar}
									{@attach tooltip({ text: toggleLabel })}
								>
									<Icon name={global.hidePageSidebar ? 'chevron_right' : 'chevron_left'} size="16px" />
								</button>
								{@render tree()}
							{/if}
						</div>
					{/snippet}
					{#snippet slotB()}
						{@render content()}
					{/snippet}
				</SplitPane>

				{#if global.screen === 'tablet' && !global.hideSidebar}
					{#if tabletOpen}
						<!-- Dışarı tıklama paneli kapatır (klavyede Esc) -->
						<div class="slc-tree-backdrop" aria-hidden="true" onclick={() => (tabletOpen = false)}></div>
						<div class="slc-tree-overlay bg-chrome text-fg-muted" data-slc-region="tree">
							{@render tree()}
						</div>
					{/if}
					<button
						type="button"
						onclick={() => (tabletOpen = !tabletOpen)}
						class="slc-tree-toggle"
						class:pl-2={!tabletOpen}
						style:left={tabletOpen ? 'min(20rem, 80%)' : '0px'}
						aria-label={tabletLabel}
						aria-expanded={tabletOpen}
						{@attach tooltip({ text: tabletLabel })}
					>
						<Icon name={tabletOpen ? 'chevron_left' : 'chevron_right'} size="16px" />
					</button>
				{/if}
			{:else}
				{@render content()}
			{/if}
		</div>
	</div>
</div>

<MobileNav bind:open={mobileNavOpen} modules={menu} {activePath} />
<CommandPalette bind:open={searchOpen} entries={searchEntries} />

<style>
	/* Ağacı aç/kapat düğmesi: bölücünün (ya da panelin) kenarında, dikeyde ortada */
	.slc-tree-toggle {
		position: absolute;
		top: 50%;
		z-index: 52;
		display: inline-flex;
		width: 1.5rem;
		height: 1.5rem;
		align-items: center;
		justify-content: center;
		padding: 1px;
		border: 1px solid var(--line-strong);
		border-radius: 9999px;
		/* Açılır yüzey rengi (bildirim paneliyle aynı): iki zeminin (ağaç / içerik) sınırında ikisinden de ayrışır */
		background-color: var(--bg-overlay);
		color: var(--fg-muted);
		box-shadow: 0 1px 3px color-mix(in oklab, var(--palette-black) 18%, transparent);
		cursor: pointer;
		transform: translate(-50%, -50%);
		user-select: none;
	}
	/* Üzerine gelince marka rengi */
	.slc-tree-toggle:hover {
		border-color: var(--accent);
		color: var(--accent-text);
	}
	/* Tablet paneli: içeriğin üstünde, solda */
	.slc-tree-overlay {
		position: absolute;
		inset-block: 0;
		left: 0;
		z-index: 50;
		width: min(20rem, 80%);
		border-right: 1px solid var(--line-strong);
		box-shadow: 8px 0 24px -8px color-mix(in oklab, var(--palette-black) 30%, transparent);
	}
	.slc-tree-backdrop {
		position: absolute;
		inset: 0;
		z-index: 49;
		background-color: color-mix(in oklab, var(--palette-black) 15%, transparent);
	}
</style>
