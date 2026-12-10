<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { appName, appLogo, appSettings } from '#lib/app/settings.js';
	import { resolve } from '$app/paths';
	import { Icon } from '#lib/components/icons/index.js';

	// Bakım modu (uygulama ayarları): yetkisi olmayan kullanıcı uygulama yerine bunu görür
	const message = $derived(appSettings()?.maintenance_message || t('maintenance_default_message'));
</script>

<main class="bg-canvas flex h-dvh items-center justify-center p-6">
	<div class="slc-card flex w-md max-w-full flex-col items-center gap-4 p-8 text-center">
		<img class="size-12 select-none" src={appLogo()} alt="" />
		<p class="text-fg-muted text-sm font-semibold">{appName()}</p>
		<span class="bg-warning-soft text-warning-text inline-flex size-12 items-center justify-center rounded-full" aria-hidden="true">
			<Icon name="settings" size={24} />
		</span>
		<h1 class="text-xl font-semibold">{t('maintenance_title')}</h1>
		<p class="text-fg-muted whitespace-pre-line">{message}</p>
		<form method="POST" action={resolve('/(auth)/logout')}>
			<button type="submit" class="slc-btn-outline">{t('logout')}</button>
		</form>
	</div>
</main>
