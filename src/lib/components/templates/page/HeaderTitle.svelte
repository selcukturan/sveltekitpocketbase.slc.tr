<script lang="ts">
	import { appName } from '#lib/app/settings.js';
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { resourceTrail } from '#lib/app/acl/access.js';
	import { menuTitle } from '#lib/app/menu/menu.js';
	import { getMyAccess } from '#lib/remotes/acl.remote.js';
	import HeaderLinks from './HeaderLinks.svelte';

	// Sayfa başlığı (Page.Header içinde): başlık verilmezse menüden gelir (sayfanın kaynağı, seçili dilde; bölümün
	// "Giriş" sayfasında bölümün adı), böylece
	// menü, konum çubuğu ve başlık hep aynı adı gösterir. Sekme başlığını (<title>) da ayarlar: sayfada ayrıca <Head> gerekmez.
	// Sağda sayfanın Belge ve Kod bağlantıları (HeaderLinks, app/docs.ts), ardından children: sayfanın eylemleri.
	type Props = {
		title?: string;
		description?: string;
		children?: Snippet;
	};

	let { title, description, children }: Props = $props();

	const resources = $derived(getMyAccess().current?.resources ?? []);
	const fromMenu = $derived.by(() => {
		// Bölümün "Giriş" sayfasında (anahtarı .intro ile biter) bölümün adı: "Giriş" yerine "Ayarlar"
		const trail = resourceTrail(resources, page.url.pathname);
		const r = trail.at(-1)?.key.endsWith('.intro') && trail.length > 1 ? trail.at(-2) : trail.at(-1);
		return r ? menuTitle({ id: r.key, title: r.label }) : '';
	});
	const text = $derived(title ?? fromMenu);
</script>

<svelte:head>
	<title>{text ? `${text} - ${appName()}` : appName()}</title>
	<meta name="description" content={description ?? appName()} />
</svelte:head>

<div class="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
	<div class="min-w-0">
		<h1 class="text-fg truncate text-lg font-semibold">{text}</h1>
		{#if description}<p class="text-fg-subtle truncate text-sm">{description}</p>{/if}
	</div>
	<div class="ml-auto flex items-center gap-2 empty:hidden">
		<HeaderLinks />
		{@render children?.()}
	</div>
</div>
