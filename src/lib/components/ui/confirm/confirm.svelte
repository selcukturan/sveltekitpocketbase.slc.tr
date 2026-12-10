<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import { focustrap } from '#lib/attachments/index.js';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { Button } from '#lib/components/ui/inputs/index.js';
	import type { ConfirmOptions } from './confirm.js';
	import { afterDialogTransitions } from '#lib/components/base/dialog/index.js';

	let { title, message, yes, no, danger = false }: ConfirmOptions = $props();

	const titleId = $props.id();

	let dialog: HTMLDialogElement | null = $state(null);
	let resolvePromise: ((value: boolean) => void) | null = null;
	/**
	 * KISITLI TARAYICI UYUMLULUĞU:
	 * closedby="none" | Yalnızca "Kapat" düğmesine basmak gerekir.
	 * closedby="closerequest" | "Kapat" düğmesi veya "Esc" tuşu ile kapatılabilir.
	 * closedby="any" | "Kapat" düğmesi, Esc tuşu veya iletişim kutusunun dışına tıklayarak kapatılabilir.
	 */
	let closedby = $state<'any' | 'none' | 'closerequest' | null | undefined>('any');

	export const open = () => {
		return show();
	};

	export const close = () => {
		hide('close', false);
	};

	const show = () => {
		// Yeni bir Promise oluşturup döndürüyoruz.
		return new Promise<boolean>((resolve) => {
			// Bu Promise'in resolve fonksiyonunu dışarıdaki değişkene atıyoruz.
			// Böylece butonlar bu fonksiyona erişebilir.

			resolvePromise = resolve;

			// DOM'un güncellenmesini bekleyip sonra dialog'u gösteriyoruz.
			tick().then(() => {
				dialog?.showModal();
			});
		});
	};

	// Kapanış beklemesiz: dialog hemen kapanır, yanıt hemen döner; animasyon CSS'te (aşağıda). İlk yanıt geçerli.
	const hide = (log: string, value: boolean) => {
		if (!resolvePromise) return;
		dialog?.close();
		resolvePromise?.(value);
		resolvePromise = null;
	};

	// Kapanış animasyonu bitince çözülür (confirm.ts bileşeni ancak o zaman söker)
	export const closed = () => afterDialogTransitions(dialog);

	const dialogAttach: Attachment = (element) => {
		if (!(element instanceof HTMLDialogElement)) {
			throw new Error('Dialog element is not an HTMLDialogElement');
		}

		const handleKeydown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.preventDefault();
				hide('confirm - handleKeydown - Esc key pressed', false);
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
				hide('handleCancel - Backdrop click', false);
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
</script>

<dialog
	{closedby}
	{@attach dialogAttach}
	class="bg-overlay text-fg border-line m-auto w-11/12 max-w-md overflow-hidden rounded-xl border p-0 shadow-2xl"
	aria-labelledby={titleId}
	bind:this={dialog}
	{@attach focustrap}
>
	<div class="flex gap-4 p-6">
		<div
			class="flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-bold {danger
				? 'bg-danger-soft text-danger-text'
				: 'bg-accent-soft text-accent-text'}"
			aria-hidden="true"
		>
			{danger ? '!' : '?'}
		</div>
		<div class="min-w-0 flex-1">
			<h2 id={titleId} class="text-base font-semibold">{title ?? t('confirm_title')}</h2>
			<p class="text-fg-muted mt-1 text-sm wrap-break-word">{message ?? t('confirm_default')}</p>
		</div>
	</div>
	<div class="bg-subtle border-line flex justify-end gap-2 border-t px-6 py-3">
		<!-- Güvenli seçenek (Hayır) varsayılan odakta: Enter yanlışlıkla onaylamaz -->
		<Button autofocus variant="ghost" color="neutral" label={no ?? t('no')} onclick={() => hide('no button clicked', false)} />
		<Button variant="filled" color={danger ? 'danger' : 'accent'} label={yes ?? t('yes')} onclick={() => hide('yes button clicked', true)} />
	</div>
</dialog>

<style>
	/* Açılış/kapanış animasyonu yalnızca CSS (mobile-nav.svelte ile aynı yöntem): `display` ve `overlay` geçişe
	   katılır (allow-discrete), tarayıcı kapanırken diyaloğu animasyon boyunca ekranda tutar; açılış @starting-style'dan
	   başlar. JS beklemez. Desteklemeyen tarayıcıda animasyonsuz açılıp kapanır. */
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
		backdrop-filter: blur(2px);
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
