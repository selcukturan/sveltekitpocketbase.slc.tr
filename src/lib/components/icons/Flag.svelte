<script lang="ts">
	// Dil bayrağı (SVG; emoji bayraklar Windows'ta harf olarak görünür). Renkler bayrağın kendisi: temadan bağımsız.
	// Dekoratif (aria-hidden): anlamı düğmenin adı verir.
	type Props = { lang: 'tr' | 'en'; size?: number; class?: string };
	let { lang, size = 20, class: classes = '' }: Props = $props();

	const id = $props.id(); // clipPath kimlikleri sayfada benzersiz olsun
</script>

<svg
	width={size}
	height={Math.round((size * 2) / 3)}
	viewBox="0 0 60 40"
	class="outline-fg/20 shrink-0 overflow-hidden rounded-[3px] outline-1 -outline-offset-1 {classes}"
	aria-hidden="true"
	data-flag={lang}
>
	{#if lang === 'tr'}
		<!-- Türkiye: kırmızı zemin, beyaz ay ve yıldız (oranlar TS 2003'e yakın, küçük boyuta sadeleştirilmiş) -->
		<rect width="60" height="40" fill="#e30a17" />
		<circle cx="21.25" cy="20" r="10" fill="#fff" />
		<circle cx="23.75" cy="20" r="8" fill="#e30a17" />
		<polygon
			fill="#fff"
			transform="translate(32.4 20) rotate(-90)"
			points="0,-5 1.18,-1.62 4.76,-1.55 1.9,0.62 2.94,4.05 0,2 -2.94,4.05 -1.9,0.62 -4.76,-1.55 -1.18,-1.62"
		/>
	{:else}
		<!-- Birleşik Krallık (İngilizce) -->
		<defs>
			<clipPath id="{id}-s"><rect width="60" height="40" /></clipPath>
			<clipPath id="{id}-t"><path d="M30,20 h30 v20 z v20 h-30 z h-30 v-20 z v-20 h30 z" /></clipPath>
		</defs>
		<g clip-path="url(#{id}-s)">
			<rect width="60" height="40" fill="#012169" />
			<path d="M0,0 L60,40 M60,0 L0,40" stroke="#fff" stroke-width="8" />
			<path d="M0,0 L60,40 M60,0 L0,40" clip-path="url(#{id}-t)" stroke="#c8102e" stroke-width="5" />
			<path d="M30,0 v40 M0,20 h60" stroke="#fff" stroke-width="12" />
			<path d="M30,0 v40 M0,20 h60" stroke="#c8102e" stroke-width="7" />
		</g>
	{/if}
</svg>
