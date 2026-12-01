// ---------------------------------------------------------------------------------------------------------------------
// Klavye bölgeleri: uygulama iskeleti dört bölgeye ayrılır (data-slc-region): üst çubuk, modül rayı, menü ağacı, içerik.
//
// - F6 / Shift+F6: sonraki / önceki bölgenin ilk odaklanabilir öğesine (VS Code, Slack gibi). Son bölgeden sonra
//   (Shift ile ilkinden önce) tuş tarayıcıya bırakılır: odak adres çubuğuna geçer, uygulama odağı hapsetmez (WCAG 2.1.2).
//   Modal pencere (diyalog, drawer, komut paleti) açıkken çalışmaz: odak pencerenin içinde kalır.
// - focusContent: "İçeriğe geç" bağlantısı ve sayfa değişimi. Odak içeriğe (<main tabindex="-1">) taşınır, görünür
//   halka çıkmaz; sonraki Tab içeriğin ilk öğesine gider. Ekran okuyucuya sayfa başlığını SvelteKit duyurur.
// - Görünmeyen bölgeler (mobilde ray, daraltılmış ağaç) atlanır.
// ---------------------------------------------------------------------------------------------------------------------

const REGION = '[data-slc-region]';
const TABBABLE =
	'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const visible = (el: Element) => {
	const rect = el.getBoundingClientRect(); // daraltılmış ağaç: kutu var ama genişliği 0
	return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};
const modalOpen = () => [...document.querySelectorAll('dialog[open]')].some((dialog) => dialog.matches(':modal'));

/** Görünen bölgeler, sayfadaki sırasıyla */
export const regions = () => [...document.querySelectorAll<HTMLElement>(REGION)].filter(visible);

/** Bölgenin ilk odaklanabilir öğesine (yoksa bölgenin kendisine) odaklan */
export function focusRegion(region: HTMLElement) {
	const first = [...region.querySelectorAll<HTMLElement>(TABBABLE)].find((el) => el.tabIndex >= 0 && visible(el));
	if (first) return first.focus();
	if (!region.hasAttribute('tabindex')) region.setAttribute('tabindex', '-1');
	region.focus();
}

/** İçeriğe atla: Tab buradan başlar, görünür odak halkası çıkmaz */
export function focusContent() {
	if (modalOpen()) return false; // odak modal pencerede kalır
	const main = document.querySelector<HTMLElement>('[data-slc-region="content"]');
	main?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
	return main !== null;
}

/** F6 / Shift+F6. İşlenirse true (preventDefault yapılmıştır); son bölgeden sonra false: tarayıcıya bırakılır. */
export function cycleRegions(e: KeyboardEvent): boolean {
	if (e.key !== 'F6' || e.ctrlKey || e.metaKey || e.altKey || modalOpen()) return false;
	const list = regions();
	if (list.length === 0) return false;
	const current = list.findIndex((region) => region.contains(document.activeElement));
	const next = current === -1 ? (e.shiftKey ? list.length - 1 : 0) : current + (e.shiftKey ? -1 : 1);
	if (next < 0 || next >= list.length) return false;
	e.preventDefault();
	focusRegion(list[next]);
	return true;
}
