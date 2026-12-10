<script lang="ts">
	import { focustrap } from '#lib/attachments/index.js';
	import { isInput } from '#lib/utils/common.js';
	import { tick } from 'svelte';
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { Toasts, createToaster } from '#lib/components/ui/toast/index.js';
	import type { Toast } from '#lib/components/ui/toast/types.js';

	/**
	 * KISIT TARAYICI UYUMLULUĞU:
	 * https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog#browser_compatibility
	 * https://caniuse.com/dialog
	 */
	let {
		children,
		onOpen,
		onClose,
		onBeforeOpen,
		onBeforeClose,
		escClose = true,
		...props
	}: {
		children?: Snippet;
		onOpen?: () => void;
		onClose?: () => void;
		onBeforeOpen?: () => boolean | Promise<boolean>;
		onBeforeClose?: () => boolean | Promise<boolean>;
		escClose?: boolean;
	} = $props();

	const compId = $props.id();
	const toasterId = `drawer-toaster-${compId}`;
	let dialog: HTMLDialogElement | null = $state(null);
	let isOpen = $state(false);

	// Drawer'a özgü toaster: her bildirim ayrı toast (aynı mesaj birleştirilmez)
	const drawerToaster = createToaster({ name: toasterId, position: 'top-center', dedupe: false });
	/**
	 * KISITLI TARAYICI UYUMLULUĞU:
	 * https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/closedBy#browser_compatibility
	 * https://caniuse.com/mdn-html_elements_dialog_closedby
	 *
	 * closedby="none" | Yalnızca "Kapat" düğmesine basmak gerekir.
	 * closedby="closerequest" | "Kapat" düğmesi veya "Esc" tuşu ile kapatılabilir.
	 * closedby="any" | "Kapat" düğmesi, Esc tuşu veya iletişim kutusunun dışına tıklayarak kapatılabilir.
	 */
	let closedby = $state<'any' | 'none' | 'closerequest' | null | undefined>('any');

	export const open = () => {
		show();
	};

	export const close = () => {
		hide();
	};

	export const toast = (toast: Toast) => {
		drawerToaster.add(toast);
	};

	export const removeToast = (id: string) => {
		drawerToaster.remove(id);
	};

	export const removeAllToast = () => {
		drawerToaster.removeAll();
	};

	const show = async () => {
		let canOpen = true;
		const result = onBeforeOpen?.();
		if (result !== undefined) {
			canOpen = result instanceof Promise ? await result : result;
		}
		if (!canOpen) return; // Açma izni yoksa fonksiyondan erken çık

		if (isOpen) return; // Eğer zaten açıksa tekrar açma
		isOpen = true; // Artık açık durumda. Kapatma işlemi CSS `.

		await tick();

		dialog?.showModal(); // Dialog elementini aç
		onOpen?.();
	};

	// Kapanış animasyonsuz ve beklemesiz: izin alınınca diyalog hemen kapanır. (Eskiden CSS animasyonu için 150 ms
	// bekleniyordu; bu arada içerik kaldırılmış, diyalog hâlâ açıktı ve o aralıkta yapılan bir işlem — ör. listede
	// arama — tabloyu eski veride takılı bırakabiliyordu.) Açılış animasyonu CSS'te durur.
	let closing = false; // onay sorulurken (onBeforeClose) ikinci bir kapatma isteği yok sayılır
	const hide = async () => {
		if (!isOpen || closing) return;
		closing = true;
		try {
			const result = onBeforeClose?.();
			const canClose = result instanceof Promise ? await result : (result ?? true);
			if (!canClose) return;
			isOpen = false;
			removeAllToast();
			dialog?.close();
			onClose?.();
		} finally {
			closing = false;
		}
	};

	const dialogAttach: Attachment = (element) => {
		if (!(element instanceof HTMLDialogElement)) {
			throw new Error('Dialog element is not an HTMLDialogElement');
		}

		const handleKeydown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') e.preventDefault(); // Her koşulda Esc tuşuna basıldığında varsayılan davranışı engelle

			if (isOpen && e.key === 'Escape' && escClose) {
				const activeElement = document.activeElement as HTMLElement;

				if (!isInput(activeElement)) hide();
			}
		};

		/**
		 * oncancel olayı, bir diyalogun kapatılma niyetinin bir "iptal" eylemi olduğunu belirtir.
		 * oncancel: Diyalog sadece kullanıcı tarafından "iptal edildiğinde" tetiklenir. Bu genellikle Esc tuşuna basılmasıdır.
		 *
		 * Ne zaman tetiklenir?
		 * Kullanıcı klavyeden Esc tuşuna bastığında.
		 *
		 * En Önemli Özelliği Nedir?
		 * oncancel olayının en güçlü yanı, event.preventDefault() metodu ile diyalogun kapanmasını engelleyebilmenizdir.
		 * Bu, özellikle kullanıcıya "Değişiklikleri kaydetmeden çıkmak istediğinize emin misiniz?" gibi bir soru sormak için idealdir.
		 *
		 * Kullanım Amacı:
		 * Kullanıcının yaptığı bir işlemi (örneğin bir formu doldurmayı) yarıda bırakıp Esc ile çıkmaya çalıştığı durumları yönetmek için kullanılır.
		 */
		const handleCancel = (e: Event) => {
			e.preventDefault();
			if (e.target === dialog) {
				hide();
			}
		};

		/**
		 * onclose: Diyalog, sebebi ne olursa olsun, her kapandığında tetiklenir.
		 * onclose olayı, diyalog penceresi kapandığında her zaman tetiklenir. Kapanma sebebinin bir önemi yoktur.
		 *
		 * Ne zaman tetiklenir?
		 * Kullanıcı Esc tuşuna bastığında (eğer oncancel ile engellenmediyse).
		 * JavaScript ile dialog.close() metodu çağrıldığında.
		 * Diyalog içindeki bir formda method="dialog" olan bir buton tıklandığında.
		 *
		 * En Önemli Özelliği Nedir?
		 * onclose olayı engellenemez. Sadece diyalog kapandıktan sonra ne yapılacağını belirlemek için kullanılır.
		 * Genellikle temizlik işlemleri (örneğin form alanlarını sıfırlamak) için idealdir.
		 *
		 * Kullanım Amacı:
		 * Diyalog kapatıldıktan sonra arayüzü veya verileri sıfırlamak, temizlemek veya son bir işlem yapmak için kullanılır.
		 */
		/* const handleClose = (e: Event) => {
			// console.log('handleClose');
		}; */

		element.addEventListener('cancel', handleCancel);
		// element.addEventListener('close', handleClose);
		element.addEventListener('keydown', handleKeydown);
		return () => {
			element.removeEventListener('cancel', handleCancel);
			// element.removeEventListener('close', handleClose);
			element.removeEventListener('keydown', handleKeydown);
		};
	};

	// Zemin içerik yüzeyi (bg-canvas): girdiler (bg-input) ve kartlar her iki temada ayrışır. Görünen kenar
	// yuvarlak ve gölgeli (bildirim paneli gibi); telefonda köşesiz, tam ekran.
	const dialogClasses =
		'bg-canvas border-line-strong sm:border-l sm:border-y sm:rounded-l-2xl m-0 w-full max-w-2xl p-0 shadow-[-16px_0_48px_-12px_color-mix(in_oklab,var(--palette-black)_35%,transparent)] overflow-hidden';
	const dialogFocusOverrideClasses = 'focus-override focus-visible:outline-focus focus-visible:outline-2 focus-visible:-outline-offset-3';
</script>

<!-- {#if isOpen} -->

<dialog {closedby} class="{dialogClasses} {dialogFocusOverrideClasses}" bind:this={dialog} {@attach focustrap} {@attach dialogAttach} {...props}>
	<Toasts toasterName={toasterId} />
	<div class="h-full w-full">
		{@render children?.()}
	</div>
</dialog>

<!-- {/if} -->

<style>
	dialog {
		position: fixed;
		top: 0;
		bottom: 0;
		right: 0;
		left: auto;

		/* max-height bug fixed */
		max-height: none;
		max-height: 100%;
		height: 100%;
	}

	/* Yalnızca açılış animasyonu (sağdan kayma), CSS ile: geçiş yalnızca [open] hâlinde tanımlı, @starting-style'dan
	   başlar. Kapanışta geçiş yok: diyalog hemen kapanır (içeriği sayfa kapanışta kaldırır; animasyonda boş panel
	   kayardı). Aynı yöntem: confirm.svelte, base/dialog, mobile-nav.svelte. */
	dialog[open] {
		opacity: 1;
		translate: 0 0;
		transition:
			opacity 150ms ease-out,
			translate 150ms ease-out;
	}
	@starting-style {
		dialog[open] {
			opacity: 0;
			translate: 200px 0;
		}
	}

	dialog::backdrop {
		background-color: color-mix(in oklab, var(--bg-backdrop) 50%, transparent);
	}
	dialog[open]::backdrop {
		opacity: 1;
		transition: opacity 150ms ease-out;
	}
	@starting-style {
		dialog[open]::backdrop {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		dialog[open],
		dialog[open]::backdrop {
			transition: none;
		}
	}
</style>
