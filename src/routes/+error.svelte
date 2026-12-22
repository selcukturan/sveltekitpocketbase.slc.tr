<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { appName } from '#lib/app/settings.js';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';

	const message = $derived(page.error?.message ? t(page.error.message, undefined, page.error.message) : t('error_generic'));
</script>

<svelte:head>
	<title>{`${page.status} - ${appName()}`}</title>
</svelte:head>

<main class="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
	<span class="text-9xl" aria-hidden="true">😮‍💨</span>
	<h1 class="text-fg text-xl font-semibold">{page.status} {message}</h1>
	<a href={resolve('/(site)')} class="text-accent-text underline">{t('login_back_home')}</a>
</main>
