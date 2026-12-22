<script lang="ts">
	import type { SvelteHTMLElements } from 'svelte/elements';
	import type { Snippet } from 'svelte';
	import { on } from 'svelte/events';

	type Placement = `${'top' | 'bottom'}-${'start' | 'center' | 'end'}` | `${'left' | 'right'}-${'start' | 'center' | 'end'}`;

	type Props = Omit<SvelteHTMLElements['div'], 'children'> & {
		animation?: boolean;
		placement?: Placement;
		matchTriggerWidth?: boolean;
		escClose?: boolean;
		trigger?: Snippet<
			[
				{
					active: boolean;
					toggle: () => void;
					open: () => void;
					close: () => void;
					attr: {
						type: 'button';
						id: string;
						popovertarget: string;
						style: string;
					};
				}
			]
		>;
		children?: Snippet<[{ close: () => void; triggerId: string }]>;
	};

	let { animation = false, placement = 'bottom-start', matchTriggerWidth = false, escClose = true, class: classes = '', trigger, children, ...rest }: Props = $props();

	const id = $props.id();

	let active = $state(false);
	let popoverEl = $state<HTMLDivElement | null>(null);
	let container = $state<HTMLDivElement | null>(null);
	const popovertarget = $derived(`${id}-popover`);
	const anchorname = $derived(`--${id}-anchor`);
	const attr = $derived({
		type: 'button' as const,
		style: 'anchor-name:var(--anchor)',
		id,
		popovertarget,
		'aria-expanded': active,
		'aria-haspopup': 'true' as const
	});

	// Gerçek durum panelden okunur: `active` tarayıcının gecikmeli toggle olayıyla güncellenir; dışarı tıklamayla
	// (light dismiss) kapanan panel o anda hâlâ açık görünürdü (open() bir şey yapmaz, toggle() yeniden açardı).
	const isOpen = () => popoverEl?.matches(':popover-open') ?? false;
	export const toggle = () => popoverEl?.togglePopover();
	export const open = () => !isOpen() && popoverEl?.showPopover();
	export const close = () => isOpen() && popoverEl?.hidePopover();
	/**
	 * Dışarıdaki bir düğmeyle kontrol: <button {...toggler.controlAttr('show')}>. Tarayıcı bu düğmeyi panelin
	 * kontrolcüsü sayar; ona basmak paneli dışarı tıklama gibi kapatmaz (onclick ile open()/toggle() çağırmak yerine).
	 */
	export const controlAttr = (action: 'show' | 'hide' | 'toggle' = 'toggle') => ({
		type: 'button' as const,
		popovertarget,
		popovertargetaction: action,
		'aria-controls': popovertarget
	});
	export const states = {
		get active() {
			return active;
		}
	};
	export const data = {
		get id() {
			return id;
		}
	};
	export const el = {
		get popoverEl() {
			return popoverEl;
		},
		get container() {
			return container;
		}
	};

	const popoverEvents = (node: HTMLElement) => {
		// Panel içindeki tıklamalar dışarıdaki işleyicilere (ör. tıklanabilir satır) gitmez. Bağlantılar hariç: SvelteKit
		// yönlendiricisi tıklamayı uygulama kökünde dinler; durdurulursa bağlantı tam sayfa yenilemeyle açılıyordu
		// (kullanıcı menüsündeki "Ayarlar").
		const destroyClick = on(node, 'click', (e: MouseEvent) => {
			if ((e.target as Element | null)?.closest?.('a[href]')) return;
			e.stopPropagation();
		});

		// ESC tuşunu yakalayıp tarayıcı davranışını engelliyoruz
		const destroyKeydown = on(document, 'keydown', (e: KeyboardEvent) => {
			if (!escClose && active && e.key === 'Escape') {
				e.preventDefault(); // Tarayıcının otomatik kapatma tetiklemesini engeller.
			}
		});

		const destroyToggle = on(node, 'toggle', (e: ToggleEvent) => {
			active = e.newState === 'open';
		});

		/* const destroyBlur = on(node, 'blur', (e: FocusEvent) => {
			if (!e.relatedTarget || !popoverEl?.contains(e.relatedTarget as Node)) {
				close();
			}
		}); */

		return () => {
			destroyClick();
			destroyKeydown();
			destroyToggle();
			/* destroyBlur(); */
		};
	};
</script>

<div
	bind:this={container}
	class="slc-toggler"
	style:--anchor={anchorname}
	onfocusout={(e: FocusEvent) => {
		if (e.relatedTarget && container?.contains(e.relatedTarget as Node)) return;
		// Odak panelin dışarıdaki kontrol düğmesine (controlAttr) geçti: kapatmayı düğmenin kendisi yapar
		if ((e.relatedTarget as HTMLElement | null)?.getAttribute?.('popovertarget') === popovertarget) return;
		const target = e.target as Node;
		queueMicrotask(() => {
			// Odaktaki eleman DOM'dan kaldırıldıysa (ör. listeden silinen satır) ya da devre dışı kaldıysa
			// (ör. tıklanınca disabled olan buton) odak kendiliğinden düşer; kapatma, odağı popover'a al.
			if (!target.isConnected || (target as HTMLButtonElement).disabled) return popoverEl?.focus();
			close();
		});
	}}
>
	<!-- Trigger -->
	{@render trigger?.({ active, toggle, open, close, attr })}

	<!-- Popover -->
	<div
		bind:this={popoverEl}
		id={popovertarget}
		tabindex="-1"
		popover="auto"
		{@attach popoverEvents}
		class={['popover', placement, classes, animation && 'animation', matchTriggerWidth && 'match-width']}
		{...rest}
	>
		{@render children?.({ close, triggerId: id })}
	</div>
</div>

<style>
	/* "container" adı Tailwind'in .container sınıfıyla (width: 100%) çakışıyordu */
	.slc-toggler {
		--default-background-color: var(--bg-overlay);
		--default-box-shadow: 0px 0px 16px -1px var(--shadow-color);
		--default-border: solid 1px var(--line-strong);
		--default-border-radius: 10px;
		--default-overflow: auto;
		--default-display: inline-block;
		display: inline-block;
		/* Kapsayıcı varsayılan olarak tetikleyici kadar geniştir. Form alanı gibi tam genişlik için:
		   <Toggler --container-width="100%" /> (Select bunu kullanır) */
		width: var(--container-width, auto);
	}

	.popover {
		position-anchor: var(--anchor);

		/* reset */
		inset: auto;
		position: fixed;
		margin: 0;
		padding: 0;
		box-sizing: border-box;
		background: transparent;
		border: none;
		outline: none;

		/* size */
		min-width: min(var(--min-width, anchor-size(width)), calc(100% - var(--gutter, 5px) * 2));
		/* min-width: min(var(--min-width, anchor-size(width)), 100%); */
		width: max-content;
		max-width: min(calc(100% - var(--gutter, 5px) * 2), var(--max-width, 100vw));

		min-height: min(var(--min-height, 0px), calc(100% - var(--gutter, 5px) * 2));
		/* min-height: var(--min-height, auto); */
		height: max-content;
		max-height: min(calc(100% - var(--gutter, 5px) * 2), var(--max-height, 100dvh));

		overflow: var(--overflow, var(--default-overflow));

		border: var(--border, var(--default-border));
		border-radius: var(--border-radius, var(--default-border-radius));
		background-color: var(--background-color, var(--default-background-color));
		box-shadow: var(--box-shadow, var(--default-box-shadow));
	}
	.popover.animation {
		/* Animasyon başlangıç ve kapanış geçiş ayarları */
		opacity: 0;
		transform: translateY(3px);
		display: none;
		transition:
			opacity 0.15s ease-out,
			transform 0.15s ease-out,
			overlay 0.15s allow-discrete,
			display 0.15s allow-discrete;
	}

	.popover:popover-open {
		display: var(--display, var(--default-display));
		flex-direction: column; /* display block iken etkisi yok */
	}

	/* Animasyon Bitiş Durumu (Açık) */
	.popover.animation:popover-open {
		opacity: 1;
		/* display: block; */
		transform: translateY(0px);
	}
	/* Animasyon Başlangıç Durumu (Açık) */
	@starting-style {
		.popover.animation:popover-open {
			opacity: 0;
			transform: translateY(3px);
		}
	}

	.popover.match-width {
		width: min(anchor-size(width), 100%);
		min-width: 0;
	}

	/* --- CSS Anchor Positioning --- */

	/* Alt/üst yönler */
	.bottom-start,
	.bottom-center,
	.bottom-end,
	.top-start,
	.top-center,
	.top-end {
		position-try-fallbacks:
			flip-block,
			flip-block flip-inline;
		/* position-try-order: most-block-size; */
	}

	/* Sol/sağ yönler — bunlarda flip-inline gerekir */
	.left-start,
	.left-center,
	.left-end,
	.right-start,
	.right-center,
	.right-end {
		position-try-fallbacks:
			flip-inline,
			flip-inline flip-block;
		/* position-try-order: most-inline-size; */
	}

	/* Alt yönler: anchor'ın altında, üstünde boşluk */
	.bottom-start {
		position-area: block-end span-inline-end;
		margin-block: var(--gutter, 5px);
	}
	.bottom-center {
		position-area: block-end span-all;
		margin-block: var(--gutter, 5px);
	}
	.bottom-end {
		position-area: block-end span-inline-start;
		margin-block: var(--gutter, 5px);
	}

	/* Üst yönler: anchor'ın üstünde, altında boşluk */
	.top-start {
		position-area: block-start span-inline-end;
		margin-block: var(--gutter, 5px);
	}
	.top-center {
		position-area: block-start span-all;
		margin-block: var(--gutter, 5px);
	}
	.top-end {
		position-area: block-start span-inline-start;
		margin-block: var(--gutter, 5px);
	}

	/* Sol yönler: anchor'ın solunda, sağında boşluk */
	.left-start {
		position-area: inline-start span-block-end;
		margin-inline: var(--gutter, 5px);
	}
	.left-center {
		position-area: inline-start span-all;
		margin-inline: var(--gutter, 5px);
	}
	.left-end {
		position-area: inline-start span-block-start;
		margin-inline: var(--gutter, 5px);
	}

	/* Sağ yönler: anchor'ın sağında, solunda boşluk */
	.right-start {
		position-area: inline-end span-block-end;
		margin-inline: var(--gutter, 5px);
	}
	.right-center {
		position-area: inline-end span-all;
		margin-inline: var(--gutter, 5px);
	}
	.right-end {
		position-area: inline-end span-block-start;
		margin-inline: var(--gutter, 5px);
	}
</style>
