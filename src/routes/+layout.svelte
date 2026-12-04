<script lang="ts">
	import '#lib/css/app.css';
	import { Icons } from '#lib/components/icons/index.js';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';

	let { children } = $props();

	const toasterName = 'app-toaster';

	// Uygulama toaster'ı (bildirimler, kullanıcı menüsü, giriş hataları) sağ üstte, üst çubuğun altında: bunlar zil ve
	// menüden gelir. Sayfaların toaster'ları altta ortada (varsayılan); ikisi üst üste binmez.
	createToaster({ name: toasterName, position: 'top-right' });
</script>

<Icons />
<Toasts {toasterName} />

{@render children?.()}
