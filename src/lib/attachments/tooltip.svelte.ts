import type { Attachment } from 'svelte/attachments';
import { isFocusable } from '#lib/utils/common.js';

// ---------------------------------------------------------------------------------------------------------------------
// Tooltip: {@attach tooltip('Metin')} ya da {@attach tooltip({ text, position, delay, hideOnClick, class })}
//
// - Tek tooltip öğesi (popover="manual", role="tooltip"): Popover API ile üst katmanda; drawer, diyalog ve popover
//   içindeki öğelerde de üstte görünür. Her gösterimde yeniden açılır: sonradan açılan bir diyaloğun da üstüne çıkar.
// - Konum CSS anchor positioning ile (s11_tooltip.css; Toggler'la aynı teknik): tetikleyiciye yapışık kalır (kaydırma,
//   yeniden boyutlanma), sığmazsa karşı tarafa döner, tetikleyici görünmez olunca gizlenir. JS konum hesaplaması yok.
// - Açılır: fare üzerine gelince (gecikmeyle; dokunuşta açılmaz) ve klavye odağında (:focus-visible, gecikmesiz).
//   Kapanır: fare çıkınca, odak gidince, tıklayınca (odaklanabilir öğelerde varsayılan) ve Esc ile (WCAG 1.4.13).
// - Metin tetikleyicinin erişilebilir adından farklıysa aria-describedby ile bağlanır (aynıysa tekrar okunmasın).
// - Olaylar belge düzeyinde tek dinleyici setiyle (olay delegasyonu): yüzlerce tooltip'li öğede de dinleyici sayısı
//   sabit. Capture fazında: uygulamadaki stopPropagation etkilemez.
// - Çok sayıda, sık kurulup kaldırılan öğe için (sanal tablo hücreleri) tooltipDelegate: kaba bir kez bağlanır, öğe
//   başına attachment yok; hangi öğenin ipucu olduğu ve metni fare üzerine gelince bulunur.
// ---------------------------------------------------------------------------------------------------------------------

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type TooltipOptions = {
	text?: string;
	position?: TooltipPosition | (string & {});
	class?: string; // ör. 'code' (eş aralıklı, sola dayalı)
	delay?: number; // fareyle açılma gecikmesi (ms); varsayılan 400
	hideOnClick?: boolean | null; // null: odaklanabilir öğelerde evet
};

const TOOLTIP_ID = 'slc-tooltip';
const ANCHOR = '--slc-tooltip-anchor';
const DEFAULT_DELAY = 400;
const WARM_MS = 500; // bir tooltip kapandıktan sonra bu süre içinde komşusu gecikmesiz açılır

export type TooltipDelegate = {
	selector: string; // ipucu gösterilecek öğeler (kabın içinde)
	text: (el: HTMLElement) => string | undefined; // fare üzerine gelince okunur; boşsa ipucu yok
	position?: TooltipPosition | (string & {});
	delay?: number;
};

type Registered = { data: TooltipOptions; hideOnClick: boolean; delegate?: TooltipDelegate };
// Olayın hedefinden bulunan tooltip'li öğe. data tembel: devredilmiş öğede metin yalnızca gösterilecekken okunur.
type Hit = { node: HTMLElement; hideOnClick: boolean; data: () => TooltipOptions };
const registry = new WeakMap<Element, Registered>();

let tooltipEl: HTMLDivElement | undefined;
let active: { node: HTMLElement; anchorName: string; describedBy: string | null } | undefined;
let showTimer: ReturnType<typeof setTimeout> | undefined;
let lastHiddenAt = 0;
let hovered: HTMLElement | undefined; // farenin içinde olduğu tooltip'li öğe (mouseenter/leave durumu)
let listening = false;

function normalize(raw: string | TooltipOptions): TooltipOptions {
	return typeof raw === 'string' ? { text: raw, position: 'bottom', hideOnClick: null } : (raw ?? {});
}

function getTooltip(): HTMLDivElement {
	if (tooltipEl?.isConnected) return tooltipEl;
	tooltipEl = document.createElement('div');
	tooltipEl.id = TOOLTIP_ID;
	tooltipEl.className = 'slc-app-tooltip';
	tooltipEl.setAttribute('role', 'tooltip');
	tooltipEl.popover = 'manual';
	document.body.appendChild(tooltipEl);
	return tooltipEl;
}

// Tetikleyicinin erişilebilir adı (yaklaşık): aria-label, yoksa görünen metin
const accessibleName = (node: HTMLElement) => (node.getAttribute('aria-label') ?? node.textContent ?? '').trim();

/** Tooltip'i öğeye bağla ve göster (zaten bu öğedeyse yalnızca içeriği yenile) */
function show(node: HTMLElement, data: TooltipOptions) {
	clearTimeout(showTimer);
	if (!data.text || !node.isConnected) return hide();
	const tooltip = getTooltip();
	if (active && active.node !== node) release();

	if (!active) {
		// anchor-name listeye eklenir: tetikleyicinin kendi çapası (ör. Toggler) bozulmaz
		const anchorName = node.style.getPropertyValue('anchor-name');
		const current = getComputedStyle(node).getPropertyValue('anchor-name');
		node.style.setProperty('anchor-name', current && current !== 'none' ? `${current}, ${ANCHOR}` : ANCHOR);
		const describedBy = node.getAttribute('aria-describedby');
		active = { node, anchorName, describedBy };
	}

	tooltip.textContent = data.text;
	tooltip.className = `slc-app-tooltip ${data.position || 'bottom'} ${data.class ?? ''}`.trim();
	if (data.text !== accessibleName(node)) {
		node.setAttribute('aria-describedby', [active.describedBy, TOOLTIP_ID].filter(Boolean).join(' '));
	}
	// Yeniden açmak: sonradan açılan bir diyaloğun/popover'ın da üstüne çıkar (üst katmanda son açılan üsttedir)
	if (tooltip.matches(':popover-open')) tooltip.hidePopover();
	tooltip.showPopover();
	tooltip.classList.add('active');
}

/** Öğeden ayır: çapa ve aria-describedby eski hâline */
function release() {
	if (!active) return;
	const { node, anchorName, describedBy } = active;
	if (anchorName) node.style.setProperty('anchor-name', anchorName);
	else node.style.removeProperty('anchor-name');
	if (describedBy) node.setAttribute('aria-describedby', describedBy);
	else node.removeAttribute('aria-describedby');
	active = undefined;
}

function hide() {
	clearTimeout(showTimer);
	if (!active) return;
	release();
	const tooltip = getTooltip();
	tooltip.classList.remove('active');
	if (tooltip.matches(':popover-open')) tooltip.hidePopover();
	lastHiddenAt = Date.now();
}

function scheduleShow(node: HTMLElement, data: TooltipOptions) {
	clearTimeout(showTimer);
	const warm = active !== undefined || Date.now() - lastHiddenAt < WARM_MS;
	const delay = Number.isFinite(data.delay) ? data.delay! : warm ? 0 : DEFAULT_DELAY;
	if (delay <= 0) return show(node, data);
	showTimer = setTimeout(() => show(node, data), delay);
}

// Hedeften yukarı doğru tooltip'i olan en yakın öğe (iç içe tooltip'te içteki kazanır). Devredilmiş kapta: kabın
// içindeki, seçiciye uyan en yakın öğe.
function hitFrom(target: EventTarget | null): Hit | undefined {
	const start = target instanceof Element ? target : null;
	for (let el = start; el; el = el.parentElement) {
		const entry = registry.get(el);
		if (!entry) continue;
		const { delegate } = entry;
		if (!delegate) return { node: el as HTMLElement, hideOnClick: entry.hideOnClick, data: () => entry.data };
		const node = start!.closest<HTMLElement>(delegate.selector);
		if (!node || !el.contains(node)) return undefined;
		return { node, hideOnClick: true, data: () => ({ text: delegate.text(node), position: delegate.position, delay: delegate.delay }) };
	}
	return undefined;
}

function listen() {
	if (listening) return;
	listening = true;
	const options = { capture: true, passive: true };

	// Fare (dokunuş değil): pointerover/pointerout kabarcıklanır; mouseenter/leave karşılığı relatedTarget ile
	document.addEventListener(
		'pointerover',
		(e) => {
			if (e.pointerType === 'touch') return;
			const hit = hitFrom(e.target);
			// Aynı öğenin çocukları arasında gezinme yeni giriş değildir: tıklamayla gizlenen tooltip ikonun üzerinde yeniden açılmaz
			if (hit?.node === hovered) return;
			hovered = hit?.node;
			if (hit) scheduleShow(hit.node, hit.data());
		},
		options
	);
	document.addEventListener(
		'pointerout',
		(e) => {
			if (!hovered || hitFrom(e.target)?.node !== hovered || hovered.contains(e.relatedTarget as Node | null)) return;
			const left = hovered;
			hovered = undefined;
			// Klavye odağı hâlâ bu öğedeyse açık kalır
			if (!left.matches(':focus-visible')) hide();
		},
		options
	);
	// Klavye: yalnızca görünür odakta (fareyle tıklayınca açılmaz), gecikmesiz. Gösterim sonraki göreve bırakılır: Esc ile
	// kapanan popover odağı düğmesine geri verirken bu olay tarayıcının popover işlemi içinde gelir ve o anda
	// showPopover() hata verir (InvalidStateError).
	document.addEventListener(
		'focusin',
		(e) => {
			const node = e.target instanceof HTMLElement && registry.has(e.target) ? e.target : undefined;
			if (!node?.matches(':focus-visible')) return;
			clearTimeout(showTimer);
			showTimer = setTimeout(() => {
				const entry = registry.get(node);
				if (entry && document.activeElement === node) show(node, entry.data);
			});
		},
		options
	);
	document.addEventListener(
		'focusout',
		(e) => {
			if (e.target === active?.node && hovered !== active?.node) hide();
		},
		options
	);
	document.addEventListener(
		'click',
		(e) => {
			if (hitFrom(e.target)?.hideOnClick) hide();
		},
		options
	);
	// Kaydırınca devredilmiş öğenin (sanal satırda geri dönüştürülen hücre) içeriği değişir: ipucu eski metinde kalmasın
	document.addEventListener(
		'scroll',
		() => {
			if (hovered && !registry.has(hovered)) {
				hovered = undefined;
				hide();
			}
		},
		options
	);
	document.addEventListener(
		'keydown',
		(e) => {
			if (e.key === 'Escape' && active) hide(); // varsayılan engellenmez: Esc diyaloğu da kapatabilir
		},
		options
	);
}

export function tooltip(tooltipData: string | TooltipOptions): Attachment {
	const data = normalize(tooltipData);

	return (node) => {
		if (!(node instanceof HTMLElement)) {
			throw new Error('Node is not an HTMLElement');
		}
		listen();

		registry.set(node, { data, hideOnClick: data.hideOnClick === true || (data.hideOnClick == null && isFocusable(node)) });

		// Seçenekler değişti (ör. dil) ve tooltip bu öğede açık: yeni metinle yenile
		if (active?.node === node) show(node, data);

		return () => {
			registry.delete(node);
			// Öğe DOM'dan kalktıysa ya da ipucu koşulla kaldırıldıysa ({@attach kosul && tooltip(…)}) gizle; yoksa ekranda
			// takılı kalırdı. Seçenekler değişince de temizlik çalışır ama attachment hemen yeniden kaydeder ve açık
			// tooltip'i yeniler: öğe DOM'daysa karar o kayıttan sonraya bırakılır.
			const drop = () => {
				if (hovered === node) {
					hovered = undefined;
					clearTimeout(showTimer); // gecikmesi dolmamış ipucu da açılmasın
				}
				if (active?.node === node) hide();
			};
			if (!node.isConnected) drop();
			else queueMicrotask(() => !registry.has(node) && drop());
		};
	};
}

/**
 * Kabın içindeki çok sayıda öğe için tek kayıt (öğe başına attachment yok): `{@attach tooltipDelegate({ selector, text })}`.
 * Sanal tablo hücreleri gibi sık kurulup kaldırılan öğelerde kullanılır. Fare öğenin üzerine gelince `text(öğe)` okunur;
 * boşsa ipucu açılmaz. Tıklayınca ve kaydırınca kapanır. Yalnızca fareyle (klavye odağı öğenin kendisinde değildir).
 */
export function tooltipDelegate(delegate: TooltipDelegate): Attachment {
	return (node) => {
		if (!(node instanceof HTMLElement)) {
			throw new Error('Node is not an HTMLElement');
		}
		listen();
		registry.set(node, { data: {}, hideOnClick: true, delegate });
		return () => {
			registry.delete(node);
			if (!node.isConnected && hovered && node.contains(hovered)) hovered = undefined;
			if (!node.isConnected && active && node.contains(active.node)) hide();
		};
	};
}
