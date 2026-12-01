<script lang="ts">
	import { appName } from '#lib/app/settings.js';
	import { getGlobalContext } from '#lib/app/global.svelte.js';
	import { t, getSelectedLang, setSelectedLang } from '#lib/app/localization/localization.svelte.js';
	import { ThemeToggle } from '#lib/components/ui/theme-toggle/index.js';
	import type { SvelteHTMLElements } from 'svelte/elements';
	import { tooltip } from '#lib/attachments/index.js';
	import { Icon, Flag } from '#lib/components/icons/index.js';
	import { Notifications } from '#lib/components/ui/notifications/index.js';
	import { can } from '#lib/app/acl/access.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';
	import UserMenu from './user-menu.svelte';
	import { refreshAll } from '$app/navigation';

	// Üst çubuk: [panel / menü düğmesi · uygulama adı] [arama] [yenile · bildirimler · dil · tema · kullanıcı menüsü]
	// Sürüm, çıkış ve (geliştirmede) veritabanı bağlantısı kullanıcı menüsünde.
	type Props = SvelteHTMLElements['header'] & {
		onMenu?: () => void; // mobilde menü düğmesi (drawer'ı açar)
		onSearch?: () => void; // menüde arama (Ctrl+K penceresi)
	};
	let { class: classes, style, onMenu, onSearch, ...attributes }: Props = $props();

	const global = getGlobalContext();

	// Odak modu: modül rayı ve menü ağacı birlikte gizlenir. Menü ağacının kendi daralt/genişlet tercihi korunur.
	const handleClick = () => {
		global.hideSidebar = !global.hideSidebar;
	};

	const tooltipText = $derived(global.hideSidebar ? t('show_panel') : t('hide_panel'));

	// Dil: iki dil arasında geçiş. Bayrak ve ad bulunulan dil ("Dil: Türkçe"), ipucu yapılacak iş ("Switch to English").
	const isTr = $derived(getSelectedLang() === 'tr');
	const toggleLanguage = () => setSelectedLang(isTr ? 'en' : 'tr');

	// Yenile: sayfanın load'ları ve etkin uzak sorguları yeniden çalışır (tam yenileme değil; açık drawer, filtre ve form
	// durumu korunur). Uygulama kabuğunda tarayıcının aşağı çekip yenilemesi kapalı olduğundan onun yerine geçer.
	let refreshing = $state(false);
	const handleRefresh = async () => {
		if (refreshing) return;
		refreshing = true;
		try {
			await refreshAll();
		} finally {
			refreshing = false;
		}
	};

	// Uygulama özellikleri (acl_resources kind: feature): izin yoksa düğme görünmez. await yok: yetkiler gelene kadar
	// yenile, bildirimler ve dil düğmelerinin yerinde iskelet (düğmeler sonradan beliriyordu). Sorgu bir kez kurulur,
	// .current okunur ($derived içinde getMyAccess() çağrılırsa yanıt bileşene ulaşmaz; bkz. user-menu).
	const accessQuery = getMyAccess();
	const accessLoaded = $derived(accessQuery.current !== undefined);
	const access = $derived(accessQuery.current?.access ?? {});
</script>

<header class="{classes} bg-chrome flex h-12 shrink-0 items-center gap-2 border-b px-2 sm:gap-4 sm:px-3" {...attributes}>
	<!-- Sol: panel düğmesi ve uygulama adı -->
	<div class="flex min-w-0 items-center gap-2 md:flex-1">
		{#if global.isMobileBreakpoint}
			<!-- Mobil: ray gizli; menü (modüller + ağaç) drawer'da -->
			<button type="button" onclick={onMenu} class="slc-icon-button" aria-label={t('menu')} aria-haspopup="dialog">
				<Icon name="menu" size={20} />
			</button>
		{:else}
			<button type="button" onclick={handleClick} class="slc-icon-button" aria-label={tooltipText} aria-pressed={global.hideSidebar} {@attach tooltip(tooltipText)}>
				<Icon name={global.hideSidebar ? 'panel_right_close' : 'panel_right_open'} size={20} />
			</button>
		{/if}
		<span class="text-fg hidden truncate text-sm font-semibold md:inline">{appName()}</span>
	</div>

	<!-- Orta: menüde arama (Ctrl+K / ⌘K ile de açılır) -->
	<div class="flex flex-1 justify-end sm:justify-center">
		<button
			type="button"
			onclick={onSearch}
			aria-haspopup="dialog"
			aria-keyshortcuts="Control+K Meta+K"
			class="slc-icon-button sm:border-line-strong sm:bg-input sm:hover:border-fg/30 sm:text-fg-subtle sm:w-full sm:max-w-sm sm:justify-start sm:gap-2 sm:border sm:px-3"
		>
			<Icon name="search" size={18} />
			<span class="sr-only flex-1 text-left text-sm sm:not-sr-only">{t('menu_search_placeholder')}</span>
			<kbd class="border-line-strong text-fg-subtle hidden rounded border px-1.5 font-sans text-[11px] md:inline">Ctrl K</kbd>
		</button>
	</div>

	<!-- Sağ: yenile, bildirimler, dil, tema, kullanıcı (yenile, bildirimler ve dil uygulama özelliği izniyle) -->
	<div class="flex items-center justify-end gap-1 md:flex-1">
		{#if !accessLoaded}
			<!-- İskelet: yenile, bildirimler, dil (düğme boyutunda; izni olmayan düğmenin yeri yetkiler gelince kalkar) -->
			{#each ['refresh', 'notifications', 'language'] as name (name)}
				<span class="inline-flex size-9 shrink-0 items-center justify-center" aria-hidden="true" data-testid="header-skeleton-{name}">
					<span class="bg-muted size-5 animate-pulse rounded-md motion-reduce:animate-none"></span>
				</span>
			{/each}
		{/if}
		{#if can(access, 'app.refresh')}<button
				type="button"
				onclick={handleRefresh}
				class="slc-icon-button"
				aria-label={t('refresh')}
				aria-busy={refreshing}
				data-testid="app-refresh"
				{@attach tooltip(t('refresh'))}
			>
				<Icon name="refresh" size={18} class={refreshing ? 'animate-spin motion-reduce:animate-none' : ''} />
			</button>{/if}
		{#if can(access, 'app.notifications')}<Notifications
				canRemoveAll={can(access, 'app.notifications.remove_all')}
				placement={global.isMobileBreakpoint ? 'bottom-center' : 'bottom-end'}
			/>{/if}
		{#if can(access, 'app.language')}
			<button
				type="button"
				onclick={toggleLanguage}
				class="slc-icon-button"
				aria-label={t('language_current')}
				data-testid="app-language"
				{@attach tooltip(isTr ? t('change_language_english') : t('change_language_turkish'))}
			>
				<Flag lang={isTr ? 'tr' : 'en'} size={20} />
			</button>
		{/if}
		<ThemeToggle />
		<span class="bg-line mx-1 hidden h-6 w-px sm:block" aria-hidden="true"></span>
		<UserMenu />
	</div>
</header>
