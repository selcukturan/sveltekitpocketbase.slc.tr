<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { tooltip } from '#lib/attachments/index.js';
	import { browser } from '$app/env';
	import { Icon } from '#lib/components/icons/index.js';
	import { THEME_COOKIE, savePreference } from '#lib/app/preferences.js';

	type ThemeStateType = {
		preference: string;
		current: string;
	};
	// Başlangıç: sunucunun ve app.html'in uyguladığı tema (çerezdeki tercih ya da uygulama ayarlarındaki varsayılan)
	let theme: ThemeStateType = $state({
		preference: browser ? (window.__slc?.theme ?? 'system') : 'system',
		current: browser && document.documentElement.classList.contains('dark') ? 'dark' : 'light'
	});

	function getMediaTheme(): string {
		return browser ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : 'light';
	}

	function toggle() {
		const upcoming_theme = theme.current === 'light' ? 'dark' : 'light';
		if (upcoming_theme === getMediaTheme()) {
			theme.preference = 'system';
		} else {
			theme.preference = upcoming_theme;
		}
		theme.current = upcoming_theme;
		// Yalnızca kullanıcı seçince kaydedilir (çerez; sunucu sonraki yüklemede bu temayla çizer). Seçilen tema işletim
		// sisteminin temasıysa 'system' kaydedilir: sistem teması değişince uygulama da değişir.
		savePreference(THEME_COOKIE, theme.preference);
	}

	$effect(() => {
		// setInitialMode
		document.documentElement.classList.toggle('dark', theme.current === 'dark');
		// Mobil tarayıcı çubuğu: --bg-chrome (palette-slate-50 / palette-night-100; app.html ile aynı değerler)
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.current === 'dark' ? '#0d121a' : '#f8fafc');
	});
</script>

<!-- İkon düğmesi: geçerli temanın ikonu (güneş / ay). İkisi de çizilir, hangisinin görüneceğini <html class="dark"> seçer:
     sunucu (SSR: tanıtım, giriş) temayı her zaman bilemez ('system'), ama sınıf boyamadan önce doğru konur (app.html).
     Böylece ilk çizimde de doğru ikon görünür; durumdan çizilseydi sunucuda hep güneş gelip sonra aya dönüyordu. -->
<button type="button" onclick={toggle} aria-label={t('change_theme')} class="slc-icon-button" {@attach tooltip(t('change_theme'))}>
	<span class="theme-icon-light"><Icon name="sun" size={20} /></span>
	<span class="theme-icon-dark"><Icon name="moon" size={20} /></span>
</button>

<style>
	.theme-icon-light,
	.theme-icon-dark {
		display: inline-flex;
	}
	.theme-icon-dark,
	:global(html.dark) .theme-icon-light {
		display: none;
	}
	:global(html.dark) .theme-icon-dark {
		display: inline-flex;
	}
</style>
