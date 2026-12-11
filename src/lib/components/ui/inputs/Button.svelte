<script lang="ts">
	import { tooltip } from '#lib/attachments/index.js';
	import Icon from '#lib/components/icons/Icon.svelte';
	import type { ButtonProps } from './type';

	let {
		variant = 'light',
		color = 'accent',
		size = 'md',
		label = '',
		startIcon,
		endIcon,
		icon,
		iconOnly = false,
		type = 'button',
		loading = false,
		class: classes = '',
		children,
		...rest
	}: ButtonProps = $props();

	// Temel buton sınıfları (geçiş efekti yok)
	const baseClasses =
		'inline-flex items-center justify-center font-semibold select-none cursor-pointer disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 border border-transparent';

	// Boyut sınıfları
	const sizeClasses = $derived(
		{
			sm: iconOnly ? 'h-8 w-8 rounded-md' : 'text-xs px-3 py-1.5 rounded-md gap-1.5',
			md: iconOnly ? 'h-10 w-10 rounded-md' : 'text-sm px-4 py-2 rounded-md gap-2',
			lg: iconOnly ? 'h-12 w-12 rounded-lg' : 'text-base px-5 py-2.5 rounded-lg gap-2.5'
		}[size]
	);

	// İkon boyutları (px)
	const iconSize = $derived(
		{
			sm: 16,
			md: 20,
			lg: 24
		}[size]
	);

	// Niyet renkleri (s04_semantic.css). filled: dolgu + üstünde okunur metin; light: yumuşak zemin + renkli metin;
	// ghost: zeminsiz, üzerine gelince yumuşak zemin. Durum dolgularında hover/active saydamlıkla (iki temada doğru yön).
	const colorClasses = $derived(
		{
			filled: {
				accent: 'bg-accent hover:bg-accent-hover active:bg-accent-active text-accent-fg',
				neutral: 'bg-inverse hover:bg-inverse/85 active:bg-inverse/75 text-fg-inverse',
				success: 'bg-success hover:bg-success/85 active:bg-success/75 text-success-fg',
				warning: 'bg-warning hover:bg-warning/85 active:bg-warning/75 text-warning-fg',
				danger: 'bg-danger hover:bg-danger/85 active:bg-danger/75 text-danger-fg',
				info: 'bg-info hover:bg-info/85 active:bg-info/75 text-info-fg'
			},
			light: {
				accent: 'bg-accent-soft hover:bg-accent-soft-hover active:bg-accent/30 text-accent-text',
				neutral: 'bg-hover hover:bg-active active:bg-fg/20 text-fg',
				success: 'bg-success-soft hover:bg-success/22 active:bg-success/30 text-success-text',
				warning: 'bg-warning-soft hover:bg-warning/22 active:bg-warning/30 text-warning-text',
				danger: 'bg-danger-soft hover:bg-danger/22 active:bg-danger/30 text-danger-text',
				info: 'bg-info-soft hover:bg-info/22 active:bg-info/30 text-info-text'
			},
			ghost: {
				accent: 'hover:bg-accent-soft active:bg-accent-soft-hover text-accent-text',
				neutral: 'hover:bg-hover active:bg-active text-fg-muted hover:text-fg',
				success: 'hover:bg-success-soft active:bg-success/22 text-success-text',
				warning: 'hover:bg-warning-soft active:bg-warning/22 text-warning-text',
				danger: 'hover:bg-danger-soft active:bg-danger/22 text-danger-text',
				info: 'hover:bg-info-soft active:bg-info/22 text-info-text'
			}
		}[variant][color]
	);
</script>

<!-- Yalnızca ikon: görünür metin yok, ad label'dan gelir (aria-label + ipucu) -->
<button
	{type}
	class="{baseClasses} {sizeClasses} {colorClasses} {classes}"
	aria-label={iconOnly && label ? label : undefined}
	{@attach tooltip(iconOnly && label ? label : '')}
	{...rest}
	disabled={loading || rest.disabled}
	aria-busy={loading || undefined}
>
	{#if iconOnly}
		{#if loading}
			<Icon name="loader" size={iconSize} class="animate-spin" />
		{:else if icon}
			<Icon name={icon} size={iconSize} />
		{/if}
	{:else}
		{#if loading}
			<Icon name="loader" size={iconSize} class="animate-spin" />
		{:else if startIcon}
			<Icon name={startIcon} size={iconSize} />
		{/if}

		{#if children}
			{@render children()}
		{:else}
			{label}
		{/if}

		{#if endIcon}
			<Icon name={endIcon} size={iconSize} />
		{/if}
	{/if}
</button>
