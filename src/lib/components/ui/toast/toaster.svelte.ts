// https://github.com/huntabyte/svelte-5-context-classes

import type { Attachment } from 'svelte/attachments';
import { getContext, onDestroy, setContext } from 'svelte';
import type { Toast, ToastTimerData, ToasterOptions } from './types.js';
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

// Süre ne zaman durur: fare üstünde, klavye odağı içinde, sekme arka planda. Herhangi biri sürdükçe durur.
type PauseReason = 'hover' | 'focus' | 'hidden';

class Toaster {
	options: Required<ToasterOptions>;
	toasts = $state<Toast[]>([]);
	// Ekran okuyucu duyuruları (Toasts bileşenindeki gizli canlı bölgelere yazılır): hatalar öncelikli
	announcement = $state({ polite: '', assertive: '' });
	#toastTimerData = new Map<string, ToastTimerData>();
	#pauseReasons = new Set<PauseReason>();

	constructor({ name, position }: Required<ToasterOptions>) {
		this.options = { name, position };

		const onVisibility = () => this.#setPaused('hidden', document.hidden);
		document.addEventListener('visibilitychange', onVisibility);

		onDestroy(() => {
			document.removeEventListener('visibilitychange', onVisibility);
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
	readonly error = (error: unknown, description?: string) => {
		const message = isHttpError(error) ? error.body.message : undefined;
		this.add({
			type: 'error',
			title: t('error'),
			description: description ?? (message ? t(message, undefined, message) : t('error_generic'))
		});
	};

	/** Ekler; aynı id'li toast varsa onu günceller (yerinde kalır, süresi yeniden başlar). id'yi döndürür. */
	readonly add = (data: Toast): string => {
		const id = data.id || crypto.randomUUID();
		const type = data.type || 'default';
		const duration = data.duration ?? (data.action ? 0 : DURATIONS[type]);
		const toast: Toast = { ...data, id, type, duration };

		const index = this.toasts.findIndex((item) => item.id === id);
		if (index >= 0) {
			this.toasts[index] = toast;
		} else if (this.options.position.startsWith('top')) {
			this.toasts.unshift(toast);
		} else {
			this.toasts.push(toast);
		}

		this.#clearTimer(id);
		if (duration > 0) this.#startTimer(id, duration);
		this.#announce(toast);
		return id;
	};

	readonly remove = (id: string) => {
		this.#clearTimer(id);
		this.toasts = this.toasts.filter((toast) => toast.id !== id);
	};

	readonly removeAll = () => {
		for (const id of [...this.#toastTimerData.keys()]) this.#clearTimer(id);
		this.toasts = [];
	};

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

export function createToaster({ name, position }: ToasterOptions) {
	if (!name) {
		throw new Error('Toaster name is required');
	}

	const defaultPosition: Required<ToasterOptions>['position'] = position ?? 'bottom-right';

	return setContext(name, new Toaster({ name, position: defaultPosition }));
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
