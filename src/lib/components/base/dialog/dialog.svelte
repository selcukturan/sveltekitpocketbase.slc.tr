<script lang="ts">
	import { tick } from 'svelte';
	import { on } from 'svelte/events';
	import type { Snippet } from 'svelte';
	import type { SvelteHTMLElements } from 'svelte/elements';

	type RelationResolveData = { confirm: boolean };
	type HideFuncType = (confirm: boolean) => void;

	type PropsType = Omit<SvelteHTMLElements['dialog'], 'children'> & {
		children: Snippet;
		onOpen?: () => void;
		onClose?: (confirm: boolean) => void;
	};

	// Native <dialog> (showModal/close, Esc ve dışarı tıklama). Açılış/kapanış animasyonu henüz yok; kapanış beklemesizdir.
	let { children, onOpen, onClose, ...rest }: PropsType = $props();

	let dialog: HTMLDialogElement | null = $state(null);
	let isOpen = $state(false);
	let resolvePromise: ((data: RelationResolveData) => void) | null = null;
	let closedby = $state<'any' | 'none' | 'closerequest' | null | undefined>('any');

	export const show = (): Promise<RelationResolveData> => {
		return new Promise<RelationResolveData>((resolve) => {
			resolvePromise = resolve;
			isOpen = true;
			tick().then(() => {
				dialog?.showModal();
				onOpen?.();
			});
		});
	};

	export const hide: HideFuncType = (confirm) => {
		if (!isOpen) return;
		dialog?.close();
		isOpen = false;
		resolvePromise?.({ confirm });
		onClose?.(confirm);
		resolvePromise = null;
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
	dialog::backdrop {
		background-color: color-mix(in oklab, var(--bg-backdrop) 50%, transparent);
	}
</style>
