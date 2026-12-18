<script lang="ts">
	import { appName } from '#lib/app/settings.js';
	import { page } from '$app/state';
	import { pageTitle } from '#lib/app/menu/menu.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';

	// Sekme başlığı (<title>) ve açıklama: "Sayfa - Uygulama". Başlık verilmezse menüden gelir (sayfanın kaynağı, seçili
	// dilde; bkz. pageTitle): menü, konum çubuğu, sayfa başlığı, sekme ve Excel dosyasının adı aynı adı kullanır.
	// Page.Header.Title bunu kendisi koyar; başlığını kendisi çizen sayfalar (Page.Header.Table gibi) <TabTitle /> ekler.
	type Props = {
		title?: string;
		description?: string;
	};

	let { title, description }: Props = $props();

	const resources = $derived(getMyAccess().current?.resources ?? []);
	const text = $derived(title ?? pageTitle(resources, page.url.pathname));
</script>

<svelte:head>
	<title>{text ? `${text} - ${appName()}` : appName()}</title>
	<meta name="description" content={description ?? appName()} />
</svelte:head>
