<script lang="ts">
	import { AppLayout } from '#lib/components/layouts/app/index.js';
	import { initGlobalContext } from '#lib/app/global.svelte.js';
	import { navigating } from '$app/state';
	import { ProgressBar } from '#lib/components/base/app-progress-bar/index.js';
	import Maintenance from '#lib/components/layouts/app/maintenance.svelte';

	let { children, data } = $props();

	initGlobalContext();

	// Sayfa tarayıcının geri/ileri önbelleğinden (bfcache) döndüyse baştan yüklenir: oturum sunucuda yeniden denetlenir
	// (çıkıştan sonra geri tuşu girişe gider) ve eski veri gösterilmez. Asıl önlem no-store (hooks.server.ts); bazı
	// tarayıcılar onu yok sayıp sayfayı yine önbelleğe alabilir.
	const onpageshow = (event: PageTransitionEvent) => {
		if (event.persisted) location.reload();
	};
</script>

<svelte:window {onpageshow} />

{#if data.maintenance}
	<Maintenance />
{:else}
	<ProgressBar navigate={navigating}>
		<AppLayout>
			{@render children?.()}
		</AppLayout>
	</ProgressBar>
{/if}
