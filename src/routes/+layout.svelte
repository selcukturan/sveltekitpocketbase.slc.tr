<script lang="ts">
	import '#lib/css/app.css';
	import { untrack } from 'svelte';
	import { beforeNavigate } from '$app/navigation';
	import { updated } from '$app/state';
	import { t } from '#lib/app/localization/index.js';
	import { Icons } from '#lib/components/icons/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';

	let { children } = $props();

	const toasterName = 'app-toaster';

	// Uygulama toaster'ı (bildirimler, kullanıcı menüsü, giriş hataları) sağ üstte, üst çubuğun altında: bunlar zil ve
	// menüden gelir. Sayfaların toaster'ları altta ortada (varsayılan); ikisi üst üste binmez.
	const toaster = createToaster({ name: toasterName, position: 'top-right' });

	// Yeni sürüm yayınlanınca (updated.current: SvelteKit sunucudaki sürümü yanıtlardan ve yoklamayla öğrenir, bkz.
	// vite.config version.pollInterval) açık sekme eski kodla kalmasın: kullanıcıya haber verilir ve sonraki sayfa
	// geçişi istemci içi değil tam yükleme olur (yeni kod indirilir). Yazılmamış form gibi açık işi bozmamak için
	// sayfa kendiliğinden yenilenmez.
	$effect(() => {
		if (!updated.current) return;
		// untrack: add toaster durumunu okuyup yazar; izlenirse effect kendini yeniden tetikler (sonsuz döngü)
		untrack(() =>
			toaster.add({
				id: 'new-version',
				type: 'info',
				title: t('new_version_title'),
				description: t('new_version_description'),
				action: { label: t('refresh'), onClick: () => location.reload() }
			})
		);
	});

	beforeNavigate(({ willUnload, to }) => {
		if (updated.current && !willUnload && to?.url) location.href = to.url.href;
	});
</script>

<Icons />
<Toasts {toasterName} />

{@render children?.()}
