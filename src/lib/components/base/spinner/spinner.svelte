<script lang="ts">
	import { t } from '#lib/app/localization/index.js';

	// Yükleniyor göstergesi: marka renginde dönen halka, ekran okuyucuya "Yükleniyor" (role="status").
	// Kısa yüklemelerde yanıp sönmesin diye kısa gecikmeyle belirir. center: bulunduğu alanı doldurup ortalanır.
	type Props = { size?: 'sm' | 'md'; center?: boolean; label?: string; class?: string };
	let { size = 'md', center = false, label, class: classes = '' }: Props = $props();
</script>

<div role="status" class="slc-spinner {center ? 'flex min-h-24 w-full flex-1 items-center justify-center p-6' : 'inline-flex'} {classes}" data-slc-spinner>
	<span
		class="border-accent/20 border-t-accent inline-block animate-spin rounded-full motion-reduce:animate-[spin_2s_linear_infinite] {size === 'sm'
			? 'size-4 border-2'
			: 'size-8 border-[3px]'}"
		aria-hidden="true"
	></span>
	<span class="sr-only">{label ?? t('loading')}</span>
</div>

<style>
	.slc-spinner {
		animation: slc-spinner-in 200ms ease-out 150ms both;
	}
	@keyframes slc-spinner-in {
		from {
			opacity: 0;
		}
	}
</style>
