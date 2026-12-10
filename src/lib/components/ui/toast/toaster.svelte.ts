// https://github.com/huntabyte/svelte-5-context-classes

import type { Attachment } from 'svelte/attachments';
import { getContext, onDestroy, onMount, setContext } from 'svelte';
import type { Toast, ToastPromiseOptions, ToastTimerData, ToasterOptions } from './types.js';
import { isHttpError } from '@sveltejs/kit';
import { t } from '#lib/app/localization/index.js';

// Varsayılan süreler (ms): okumaya yetecek kadar; hata en uzun. Eylem düğmeli toast kendiliğinden kapanmaz (WCAG
// 2.2.1: kullanıcı eylemi yetiştirebilmeli); süre açıkça verilirse o geçerli. 0: kendiliğinden kapanmaz.
const DURATIONS: Record<NonNullable<Toast['type']>, number> = {
	default: 4000,
	success: 4000,
	info: 6000,
	warning: 6000,
	error: 8000,
	loading: 0
};

// Uzun metin daha uzun kalır: tür süresinin altına inmez, 15 sn'yi geçmez
// (süresiz türler, ör. yükleniyor, süresiz kalır)
const readingTime = (toast: Toast) => {
	const base = DURATIONS[toast.type ?? 'default'];
	if (base === 0) return 0;
	const length = `${toast.title ?? ''} ${toast.description ?? ''}`.length;
	return Math.min(15000, Math.max(base, 1500 + length * 60));
};

// Aynı mesaj: id'si verilmemiş, eylemsiz ve tür, başlık, açıklama aynı
const sameMessage = (a: Toast, b: Toast) => a.type === b.type && a.title === b.title && a.description === b.description && !a.action && !b.action;

// Süre ne zaman durur: fare üstünde, klavye odağı içinde, sekme arka planda. Herhangi biri sürdükçe durur.
type PauseReason = 'hover' | 'focus' | 'hidden';

/** Hata toast'unun başlığı ve açıklaması (error() ve promise() hatası için): HttpError'da sunucu mesajı, değilse genel metin. */
export const errorToast = (error: unknown, description?: string): Toast => {
	const message = isHttpError(error) ? error.body.message : undefined;
	return { title: t('error'), description: description ?? (message ? t(message, undefined, message) : t('error_generic')) };
};

class Toaster {
	options: Required<ToasterOptions>;
	toasts = $state<Toast[]>([]); // görünenler (en fazla options.max)
	#queue: Toast[] = []; // sırası bekleyenler (görünür yer açılınca çıkar)
	#autoIds = new Set<string>(); // id'si verilmeden eklenenler (birleştirmeye açık)
	// Toasts bileşeni bağlar (top-layer.ts): toast eklenince/güncellenince kabı üst katmanın en üstüne çıkarır
	onRaise: (() => void) | undefined;
	// Ekran okuyucu duyuruları (Toasts bileşenindeki gizli canlı bölgelere yazılır): hatalar öncelikli
	announcement = $state({ polite: '', assertive: '' });
	#toastTimerData = new Map<string, ToastTimerData>();
	#pauseReasons = new Set<PauseReason>();

	constructor({ name, position, max, dedupe }: Required<ToasterOptions>) {
		this.options = { name, position, max, dedupe };

		// Sekme arka plandayken süre durur. onMount: yalnızca tarayıcıda (tanıtım ve giriş sayfaları SSR ile çizilir)
		onMount(() => {
			const onVisibility = () => this.#setPaused('hidden', document.hidden);
			document.addEventListener('visibilitychange', onVisibility);
			return () => document.removeEventListener('visibilitychange', onVisibility);
		});

		onDestroy(() => {
			// Bileşen yok edildiğinde tüm zamanlayıcıları temizle
			for (const timerData of this.#toastTimerData.values()) {
				clearTimeout(timerData.timeoutId);
			}
			this.#toastTimerData.clear();
			this.toasts = [];
		});
	}

	// Kısa yollar: toaster.success(t('toast_saved_title')) | toaster.error(error)
	readonly success = (title: string, description?: string) => this.add({ type: 'success', title, description });

	// HttpError ise sunucu mesajı (çeviri anahtarı olabilir), değilse genel hata metni gösterilir
	readonly error = (error: unknown, description?: string) => this.add({ type: 'error', ...errorToast(error, description) });

	/**
	 * Ekler; id'si verilen toast zaten varsa (görünen ya da kuyrukta) onu günceller, süresi yeniden başlar.
	 * id verilmeden aynı mesaj tekrar gelirse yeni toast açılmaz, sayaç artar (×2). Görünen sayısı doluysa kuyruğa girer.
	 * Toast'un id'sini döndürür (update/remove için).
	 */
	readonly add = (data: Toast): string => {
		const type = data.type || 'default';
		if (!data.id && this.options.dedupe) {
			const same = [...this.toasts, ...this.#queue].find((item) => this.#autoIds.has(item.id!) && sameMessage(item, { ...data, type }));
			if (same) return this.#put({ ...same, count: (same.count ?? 1) + 1 });
		}
		const id = data.id || crypto.randomUUID();
		if (!data.id) this.#autoIds.add(id);
		return this.#put({ ...data, id, type, count: data.count ?? 1 });
	};

	/** Var olan toast'u değiştirir (ör. yükleniyor → tamamlandı). Süre verilmediyse yeni türe göre yeniden hesaplanır. */
	readonly update = (id: string, patch: Partial<Toast>): boolean => {
		const current = this.toasts.find((item) => item.id === id) ?? this.#queue.find((item) => item.id === id);
		if (!current) return false;
		const next = { ...current, ...patch, id };
		if (patch.duration === undefined) delete next.duration;
		this.#put(next);
		return true;
	};

	/**
	 * İşlem süresince "yükleniyor" toast'u, bitince aynı toast başarı ya da hata olarak güncellenir. Sözü (promise) aynen
	 * döndürür: `const data = await toaster.promise(save(), { loading: 'Kaydediliyor', success: 'Kaydedildi', error: 'Hata' })`
	 * Kullanıcı yükleniyor toast'unu kapattıysa sonuç yeni toast olarak eklenir (hata gözden kaçmasın).
	 */
	readonly promise = <T>(promise: Promise<T>, messages: ToastPromiseOptions<T>): Promise<T> => {
		const asToast = (m: string | Toast): Toast => (typeof m === 'string' ? { title: m } : m);
		const id = this.add({ ...asToast(messages.loading), type: 'loading', duration: 0 });
		const settle = (toast: Toast) => {
			if (!this.update(id, toast)) this.add(toast);
		};
		promise.then(
			(value) => {
				const m = typeof messages.success === 'function' ? messages.success(value) : messages.success;
				settle({ type: 'success', closable: true, ...asToast(m) });
			},
			(error: unknown) => {
				const m = typeof messages.error === 'function' ? messages.error(error) : messages.error;
				settle({ type: 'error', closable: true, ...asToast(m) });
			}
		);
		return promise;
	};

	readonly remove = (id: string) => {
		this.#clearTimer(id);
		this.#autoIds.delete(id);
		this.#queue = this.#queue.filter((toast) => toast.id !== id);
		const before = this.toasts.length;
		this.toasts = this.toasts.filter((toast) => toast.id !== id);
		if (this.toasts.length < before) this.#promote();
	};

	readonly removeAll = () => {
		for (const id of [...this.#toastTimerData.keys()]) this.#clearTimer(id);
		this.#autoIds.clear();
		this.#queue = [];
		this.toasts = [];
	};

	// Görünen toast'u yerinde günceller, kuyruktakini kuyrukta; yoksa yer varsa gösterir, yoksa kuyruğa alır
	#put(data: Toast): string {
		const id = data.id!;
		const toast: Toast = { ...data, duration: data.duration ?? (data.action ? 0 : readingTime(data)) };
		const visible = this.toasts.findIndex((item) => item.id === id);
		const queued = this.#queue.findIndex((item) => item.id === id);
		if (visible >= 0) {
			this.toasts[visible] = toast;
			this.#restartTimer(toast);
		} else if (queued >= 0) {
			this.#queue[queued] = toast;
		} else if (this.toasts.length < this.options.max) {
			this.#show(toast);
		} else {
			this.#queue.push(toast);
		}
		this.#announce(toast);
		this.onRaise?.();
		return id;
	}

	#show(toast: Toast) {
		if (this.options.position.startsWith('top')) this.toasts.unshift(toast);
		else this.toasts.push(toast);
		this.#restartTimer(toast);
	}

	// Görünür yer açıldı: kuyruktan sıradaki (süresi görünür olunca başlar)
	#promote() {
		while (this.toasts.length < this.options.max && this.#queue.length) this.#show(this.#queue.shift()!);
	}

	#restartTimer(toast: Toast) {
		this.#clearTimer(toast.id!);
		if (toast.duration! > 0) this.#startTimer(toast.id!, toast.duration!);
	}

	// --- Duyuru ---

	// Aynı metin art arda gelirse de duyurulsun: önce boşaltılır, sonraki karede yazılır
	#announce(toast: Toast) {
		const text = [toast.title, toast.description].filter(Boolean).join('. ');
		if (!text) return;
		const key = toast.type === 'error' ? 'assertive' : 'polite';
		this.announcement[key] = '';
		requestAnimationFrame(() => (this.announcement[key] = text));
	}

	// --- Zamanlayıcılar ---

	#startTimer(id: string, durationMs: number) {
		const paused = this.#pauseReasons.size > 0;
		this.#toastTimerData.set(id, {
			timeoutId: paused ? undefined : setTimeout(() => this.remove(id), durationMs),
			remainingMs: durationMs,
			startedAt: Date.now()
		});
	}

	#clearTimer(id: string) {
		const timerData = this.#toastTimerData.get(id);
		if (!timerData) return;
		clearTimeout(timerData.timeoutId);
		this.#toastTimerData.delete(id);
	}

	#setPaused(reason: PauseReason, on: boolean) {
		const wasPaused = this.#pauseReasons.size > 0;
		if (on) this.#pauseReasons.add(reason);
		else this.#pauseReasons.delete(reason);
		const isPaused = this.#pauseReasons.size > 0;
		if (!wasPaused && isPaused) this.#pauseAll();
		if (wasPaused && !isPaused) this.#resumeAll();
	}

	#pauseAll() {
		const now = Date.now();
		for (const [id, timerData] of this.#toastTimerData) {
			if (timerData.timeoutId === undefined) continue; // zaten duruyor
			clearTimeout(timerData.timeoutId);
			const remainingMs = Math.max(0, timerData.remainingMs - (now - timerData.startedAt));
			this.#toastTimerData.set(id, { ...timerData, timeoutId: undefined, remainingMs });
		}
	}

	#resumeAll() {
		const now = Date.now();
		for (const [id, timerData] of this.#toastTimerData) {
			if (timerData.timeoutId !== undefined) continue;
			this.#toastTimerData.set(id, { ...timerData, startedAt: now, timeoutId: setTimeout(() => this.remove(id), timerData.remainingMs) });
		}
	}

	// --- Attachment: toaster kabı (fare ve klavye odağı içindeyken süre durur) ---

	readonly attach: Attachment = (element) => {
		if (!(element instanceof HTMLElement)) {
			throw new Error('toast must be attached to an HTMLElement');
		}

		const onEnter = () => this.#setPaused('hover', true);
		const onLeave = () => this.#setPaused('hover', false);
		const onFocusIn = () => this.#setPaused('focus', true);
		const onFocusOut = (e: FocusEvent) => {
			if (!element.contains(e.relatedTarget as Node | null)) this.#setPaused('focus', false);
		};

		element.addEventListener('mouseenter', onEnter);
		element.addEventListener('mouseleave', onLeave);
		element.addEventListener('focusin', onFocusIn);
		element.addEventListener('focusout', onFocusOut);

		return () => {
			element.removeEventListener('mouseenter', onEnter);
			element.removeEventListener('mouseleave', onLeave);
			element.removeEventListener('focusin', onFocusIn);
			element.removeEventListener('focusout', onFocusOut);
		};
	};
}

export function createToaster({ name, position, max, dedupe }: ToasterOptions) {
	if (!name) {
		throw new Error('Toaster name is required');
	}

	// Sol alt: masaüstünde menü ağacının boş alt kısmı. Sağ alt form düğmelerini ("Güncelle", drawer), orta alt tablo
	// sayfalamasını örtüyordu.
	const defaultPosition: Required<ToasterOptions>['position'] = position ?? 'bottom-center';

	return setContext(name, new Toaster({ name, position: defaultPosition, max: max ?? 3, dedupe: dedupe ?? true }));
}

export function getToaster(toasterName: string) {
	if (!toasterName) {
		throw new Error('Toaster name is required');
	}

	const toasterInstance = getContext<ReturnType<typeof createToaster>>(toasterName);

	if (!toasterInstance) {
		throw new Error('Toaster context not found. Make sure you have called createToaster in an ancestor component.');
	}

	return toasterInstance;
}
