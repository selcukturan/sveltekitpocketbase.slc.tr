<script lang="ts">
	import { tick } from 'svelte';
	import { on } from 'svelte/events';
	import type { Snippet } from 'svelte';
	import type { SvelteHTMLElements } from 'svelte/elements';
	import { afterDialogTransitions } from './transitions.js';

	type RelationResolveData = { confirm: boolean };
	type HideFuncType = (confirm: boolean) => void;

	type PropsType = Omit<SvelteHTMLElements['dialog'], 'children'> & {
		children: Snippet;
		onOpen?: () => void;
		onClose?: (confirm: boolean) => void;
	};

	// Native <dialog> (showModal/close, Esc ve dışarı tıklama). Açılış/kapanış animasyonu CSS'te (aşağıda, confirm ile aynı);
	// kapanış beklemesiz: close(), yanıt ve onClose hemen. Yalnızca içerik, kapanış animasyonu bitince kaldırılır.
	let { children, onOpen, onClose, ...rest }: PropsType = $props();

	let dialog: HTMLDialogElement | null = $state(null);
	let isOpen = $state(false); // içerik çiziliyor mu (kapanış animasyonu boyunca da true)
	let generation = 0; // animasyon sürerken yeniden açılırsa eski kapanışın içeriği kaldırması engellenir
	let resolvePromise: ((data: RelationResolveData) => void) | null = null;
	let closedby = $state<'any' | 'none' | 'closerequest' | null | undefined>('any');

	export const show = (): Promise<RelationResolveData> => {
		return new Promise<RelationResolveData>((resolve) => {
			resolvePromise = resolve;
			generation++;
			isOpen = true;
			tick().then(() => {
				dialog?.showModal();
				onOpen?.();
			});
		});
	};

	export const hide: HideFuncType = (confirm) => {
		if (!dialog?.open) return;
		dialog.close();
		resolvePromise?.({ confirm });
		onClose?.(confirm);
		resolvePromise = null;
		const closing = generation;
		void afterDialogTransitions(dialog).then(() => {
			if (closing === generation && !dialog?.open) isOpen = false;
		});
	};

	const dialogEvents = (dialogElement: HTMLElement) => {
		if (!(dialogElement instanceof HTMLDialogElement)) {
			throw new Error('Dialog element is not an HTMLDialogElement');
		}

		const destroyKeydown = on(dialogElement, 'keydown', (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.preventDefault();
				hide(false);
			}
		});
		const destroyCancel = on(dialogElement, 'cancel', (e: Event) => {
			e.preventDefault();
			if (e.target === dialogElement) {
				hide(false);
			}
		});

		return () => {
			destroyKeydown();
			destroyCancel();
		};
	};
</script>

<dialog {closedby} {@attach dialogEvents} bind:this={dialog} {...rest}>
	{#if isOpen}
		{@render children?.()}
	{/if}
</dialog>

<style>
	/* Açılış/kapanış animasyonu yalnızca CSS (confirm.svelte ve mobile-nav.svelte ile aynı yöntem) */
	dialog {
		opacity: 0;
		translate: 0 20px;
		transition:
			opacity 150ms ease-out,
			translate 150ms ease-out,
			display 150ms allow-discrete,
			overlay 150ms allow-discrete;
	}
	dialog[open] {
		opacity: 1;
		translate: 0 0;
	}
	@starting-style {
		dialog[open] {
			opacity: 0;
			translate: 0 20px;
		}
	}

	dialog::backdrop {
		background-color: color-mix(in oklab, var(--bg-backdrop) 50%, transparent);
		opacity: 0;
		transition:
			opacity 150ms ease-out,
			display 150ms allow-discrete,
			overlay 150ms allow-discrete;
	}
	dialog[open]::backdrop {
		opacity: 1;
	}
	@starting-style {
		dialog[open]::backdrop {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		dialog,
		dialog::backdrop {
			transition: none;
		}
	}
</style>
