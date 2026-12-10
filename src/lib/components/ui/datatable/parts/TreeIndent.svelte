<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ClassValue } from 'svelte/elements';

	// Ağaç sırasıyla gelen satırlarda (ör. Ayarlar → Kaynaklar, Yetkiler) hücre içeriğini seviyeye göre içeri alır ve her
	// seviyeye dikey bir kılavuz çizgisi çizer. Çizgi hücrenin tam yüksekliğindedir: alt alta satırlarda kesintisiz görünür.
	// DataCell'in içinde kullanılır (hücre position: relative).
	type Props = { depth: number; class?: ClassValue; children: Snippet };
	let { depth, class: classes, children }: Props = $props();
</script>

{#if depth > 0}
	<span class="slc-tree-guides" style:width="{depth * 1.25}rem" aria-hidden="true"></span>
{/if}
<span class={classes} style:padding-left="{depth * 1.25}rem">{@render children()}</span>

<style>
	.slc-tree-guides {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 12px; /* hücrenin sol padding'i (DataCell) */
		pointer-events: none;
		/* Her 1.25rem'lik seviyenin ortasına yakın (16px ikonun ortası) 1px çizgi */
		background-image: linear-gradient(
			to right,
			transparent calc(0.5rem - 0.5px),
			var(--_dt-border-strong) calc(0.5rem - 0.5px) calc(0.5rem + 0.5px),
			transparent calc(0.5rem + 0.5px)
		);
		background-size: 1.25rem 100%;
		background-repeat: repeat-x;
	}
</style>
