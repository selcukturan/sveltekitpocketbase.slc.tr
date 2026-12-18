import type { Attachment } from 'svelte/attachments';

// ---------------------------------------------------------------------------------------------------------------------
// Toaster'ı en üst katmanda tutar.
// - Toaster kabı popover="manual": üst katmanda; her yeni toast'ta yeniden açılır, sonradan açılan diyaloğun ve
//   açılır panelin de üstüne çıkar (üst katmanda son açılan üsttedir).
// - Modal diyalog açıkken diyaloğun dışındaki her şey inert olur: toast görünür ama düğmeleri tıklanmaz, canlı bölge
//   duyurusu okunmaz. Bu yüzden sarmalayıcı (canlı bölgeler + kap) en son açılan modal diyaloğun içine taşınır, diyalog
//   kapanınca yerine (yer tutucu yorum) döner. Zaten bir diyalog içinde duran toaster (Drawer'ın kendi toaster'ı) taşınmaz.
// - Sarmalayıcı bileşenin tek kök öğesidir: Svelte yok ederken yalnızca onu kaldırır (komşu düğümlere dokunmaz).
// ---------------------------------------------------------------------------------------------------------------------

// Açık modal diyaloglar, açılma sırasıyla (sonuncu en üstte). Tek MutationObserver tüm toaster'lara yeter.
const modals: HTMLDialogElement[] = [];
const listeners = new Set<() => void>();
let observer: MutationObserver | undefined;

function sync() {
	for (const dialog of [...modals]) if (!dialog.open || !dialog.isConnected) modals.splice(modals.indexOf(dialog), 1);
	for (const dialog of document.querySelectorAll('dialog')) {
		if (dialog.open && dialog.matches(':modal') && !modals.includes(dialog)) modals.push(dialog);
	}
	for (const listener of listeners) listener();
}

function watch(listener: () => void) {
	listeners.add(listener);
	if (!observer) {
		observer = new MutationObserver((records) => {
			if (records.some((r) => r.target instanceof HTMLDialogElement || r.type === 'childList')) sync();
		});
		observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
		sync();
	}
	return () => {
		listeners.delete(listener);
		if (!listeners.size) {
			observer?.disconnect();
			observer = undefined;
		}
	};
}

/**
 * Sarmalayıcıya bağlanır; `getPopover`: üst katmandaki kap. Dönen `raise()` her yeni ya da güncellenen toast'ta çağrılır
 * (kabı yeniden açıp en üste çıkarır). Kap toast kalmayınca da açık kalır (boş kabın yüksekliği yok; kapatmak çıkış
 * animasyonunu keserdi).
 */
export function createTopLayer(getPopover: () => HTMLElement | undefined) {
	let retry: ReturnType<typeof setTimeout> | undefined;
	const raise = () => {
		clearTimeout(retry);
		const popover = getPopover();
		if (!popover?.isConnected) return;
		if (popover.matches(':popover-open')) popover.hidePopover();
		try {
			popover.showPopover();
		} catch {
			// Tarayıcı o sırada başka bir popover'ı açıp kapatıyor (InvalidStateError): kap kapalı, toast'lar görünmez kalmasın
			retry = setTimeout(raise);
		}
	};

	const attach: Attachment<HTMLElement> = (wrapper) => {
		const inDialog = Boolean(wrapper.parentElement?.closest('dialog'));
		const placeholder = document.createComment('toaster');
		wrapper.before(placeholder);

		const place = () => {
			const target = inDialog ? undefined : modals.at(-1);
			if (target && wrapper.parentNode !== target) target.append(wrapper);
			else if (!target && wrapper.previousSibling !== placeholder) placeholder.after(wrapper);
			raise(); // DOM'dan çıkan popover kapanır; yeniden aç
		};
		const stop = watch(place);
		place();

		return () => {
			stop();
			clearTimeout(retry);
			placeholder.remove();
		};
	};

	return { attach, raise };
}
