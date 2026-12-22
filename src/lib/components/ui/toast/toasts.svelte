<script lang="ts">
	import { t } from '#lib/app/localization/index.js';
	import type { ToasterOptions, Toast, ToastsProps } from './types.js';
	import { getToaster } from './toaster.svelte.js';
	import { fly } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { Icon, type IconKey } from '#lib/components/icons/index.js';
	import { createTopLayer } from './top-layer.js';

	const { toasterName = 'app-toaster' }: ToastsProps = $props();

	// svelte-ignore state_referenced_locally
	const toaster = getToaster(toasterName);

	const positionClasses: Record<Required<ToasterOptions>['position'], string> = {
		'bottom-left': 'bottom-2 left-2 items-start',
		'top-left': 'top-2 left-2 items-start',
		// Üst çubuk (h-12) görünür kalır
		'top-right': 'top-14 right-2 items-end',
		'bottom-right': 'bottom-2 right-2 items-end',
		'top-center': 'top-2 left-1/2 -translate-x-1/2 items-center',
		'bottom-center': 'bottom-2 left-1/2 -translate-x-1/2 items-center'
	};
	// Kap popover="manual" (üst katman): tarayıcının popover varsayılanları (ortada, kenarlıklı, zeminli) sıfırlanır
	const toasterRootClasses = `fixed inset-auto m-0 w-full overflow-visible border-0 bg-transparent p-0 px-2 text-fg sm:w-auto flex flex-col gap-2 ${positionClasses[toaster.options.position]}`;

	// Üst katman ve modal diyalog içine taşıma (top-layer.ts)
	let popoverEl = $state<HTMLDivElement>();
	const layer = createTopLayer(() => popoverEl);
	toaster.onRaise = layer.raise;
	// Toast: nötr kart (açılır yüzey rengi), türün rengi yalnızca soldaki şeritte ve ikonda. Doygun renkli zeminler
	// koyu temada ve farklı monitörlerde göz yoruyordu; metin her türde aynı (okunaklı) renkte.
	type ToastType = Required<Toast>['type'];
	const tones: Record<ToastType, { bar: string; icon: string }> = {
		info: { bar: 'bg-info', icon: 'bg-info-soft text-info-text' },
		success: { bar: 'bg-success', icon: 'bg-success-soft text-success-text' },
		warning: { bar: 'bg-warning', icon: 'bg-warning-soft text-warning-text' },
		error: { bar: 'bg-danger', icon: 'bg-danger-soft text-danger-text' },
		loading: { bar: 'bg-fg-subtle', icon: 'bg-muted text-fg-muted' },
		default: { bar: 'bg-fg-subtle', icon: 'bg-muted text-fg-muted' }
	};
	// Hareketi azalt tercihinde geçişler anında
	const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	const motion = reduceMotion ? 0 : 200;
	// Giriş ve çıkış yönü: kenara doğru (üstteki toaster yukarı, alttaki aşağı)
	const offset = toaster.options.position.startsWith('top') ? -20 : 20;

	const icons: Record<ToastType, IconKey> = {
		info: 'info',
		success: 'circle_check',
		warning: 'circle_alert',
		error: 'circle_x',
		loading: 'loader',
		default: 'bell'
	};
</script>

<!-- Tek kök: modal diyalog açıkken bütünüyle diyaloğun içine taşınır (top-layer.ts) -->
<div class="contents" {@attach layer.attach}>
	<!-- Ekran okuyucu: sayfada hep duran iki canlı bölge (sonradan eklenen bölge güvenilir duyurulmaz). Görünür toast'lar
     duyuru yapmaz; metin bir kez okunur. Hatalar öncelikli (assertive). -->
	<div class="sr-only" aria-live="polite" aria-atomic="true">{toaster.announcement.polite}</div>
	<div class="sr-only" aria-live="assertive" aria-atomic="true">{toaster.announcement.assertive}</div>

	<!-- Toaster: üst katmanda (popover); fare ya da klavye odağı içindeyken süreler durur -->
	<div bind:this={popoverEl} popover="manual" class={toasterRootClasses} {@attach toaster.attach} data-slc-toaster={toaster.options.name}>
		<!-- Toasts -->
		{#each toaster.toasts as toast (toast.id)}
			{const toastId = $derived(toast.id)}
			{const toastType = $derived(toast.type ?? 'default')}
			<!-- Toast -->
			<!-- Giriş fly (slide değil): yeni toast hemen tam yüksekliğinde yer alır, diğerlerini flip kaydırır. slide yüksekliği
			     0'dan büyütürken flip de aynı kaymayı uygular; eski toast'lar önce geri sıçrayıp sonra yeniden çıkıyormuş gibi görünürdü. -->
			<div
				in:fly={{ y: offset, duration: motion }}
				out:fly={{ y: offset, duration: motion }}
				animate:flip={{ duration: motion }}
				class="border-line-strong bg-overlay relative flex w-full items-start gap-3 overflow-hidden rounded-xl border p-3 pl-4 shadow-lg sm:w-96"
				data-slc-toast={toastType}
			>
				<span class="{tones[toastType].bar} absolute inset-y-0 left-0 w-1" aria-hidden="true"></span>
				<span class="{tones[toastType].icon} inline-flex size-8 shrink-0 items-center justify-center rounded-full" aria-hidden="true">
					<Icon name={icons[toastType]} size={18} class={toastType === 'loading' ? 'animate-spin motion-reduce:animate-none' : ''} />
				</span>
				<div class="min-w-0 flex-1 pt-0.5">
					<p class="text-fg text-sm font-semibold">
						{toast.title}
						<!-- Aynı mesaj tekrarlandı (birleştirildi) -->
						{#if (toast.count ?? 1) > 1}<span class="bg-muted text-fg-muted ml-1 rounded-full px-1.5 py-px text-xs tabular-nums" data-slc-toast-count>
								×{toast.count}
							</span>{/if}
					</p>
					{#if toast.description}<p class="text-fg-muted mt-0.5 text-sm wrap-break-word">{toast.description}</p>{/if}
					{#if toastId && toast.action}
						<button type="button" class="slc-btn-outline mt-2 h-8 px-3 text-xs" onclick={() => toast.action?.onClick(toastId)}>
							{toast.action.label}
						</button>
					{/if}
				</div>
				{#if toastId && toast.closable !== false}
					<button
						type="button"
						class="text-fg-subtle hover:bg-hover hover:text-fg -mt-1 -mr-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md"
						onclick={() => toaster.remove(toastId)}
						aria-label={t('close')}
					>
						<Icon name="close" size={16} />
					</button>
				{/if}
			</div>
		{/each}
	</div>
</div>
