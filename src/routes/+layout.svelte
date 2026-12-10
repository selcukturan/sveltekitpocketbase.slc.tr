<script lang="ts">
	import '#lib/css/app.css';
	import { untrack } from 'svelte';
	import { afterNavigate } from '$app/navigation';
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
	// geçişinden sonra sayfa yenilenir (yeni kod indirilir). Yazılmamış form gibi açık işi bozmamak için sayfa
	// kendiliğinden, geçiş olmadan yenilenmez.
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

	// Geçiş tamamlandıktan sonra (afterNavigate, beforeNavigate değil): SvelteKit beforeNavigate dinleyicilerinin hepsini
	// çağırır, biri iptal etse de. Burada tam yükleme başlatılsaydı kaydedilmemiş formun iptali (Form.svelte) işe yaramaz,
	// uygulamanın onayıyla tarayıcının "siteden ayrıl" uyarısı üst üste çıkardı. Geçiş tamamlandıysa form izin vermiştir;
	// yeni sayfada kaydedilmemiş bir şey yoktur. Yalnızca hash değişen geçişler (drawer aç/kapa) yenilemez.
	afterNavigate(({ from, to, type }) => {
		if (!updated.current || type === 'enter' || !from || !to) return;
		if (from.url.pathname === to.url.pathname && from.url.search === to.url.search) return;
		location.reload();
	});

	// Sayfa tarayıcının geri/ileri önbelleğinden (bfcache) döndüyse baştan yüklenir: oturum sunucuda yeniden denetlenir
	// (çıkıştan sonra geri tuşu uygulama yerine girişe, girişten sonra giriş yerine uygulamaya gider) ve eski içerik
	// gösterilmez. Asıl önlem no-store (hooks.server.ts); bazı tarayıcılar onu yok sayıp sayfayı yine önbelleğe alabilir.
	const onpageshow = (event: PageTransitionEvent) => {
		if (event.persisted) location.reload();
	};
</script>

<svelte:window {onpageshow} />

<Icons />
<Toasts {toasterName} />

{@render children?.()}
