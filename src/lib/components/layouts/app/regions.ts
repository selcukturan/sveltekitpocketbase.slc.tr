// ---------------------------------------------------------------------------------------------------------------------
// Klavye bölgeleri: uygulama iskeleti dört bölgeye ayrılır (data-slc-region): üst çubuk, modül rayı, menü ağacı, içerik.
//
// - F6 / Shift+F6: sonraki / önceki bölgenin ilk odaklanabilir öğesine (VS Code, Slack gibi). Son bölgeden sonra
//   (Shift ile ilkinden önce) tuş tarayıcıya bırakılır: odak adres çubuğuna geçer, uygulama odağı hapsetmez (WCAG 2.1.2).
//   Modal pencere (diyalog, drawer, komut paleti) açıkken çalışmaz: odak pencerenin içinde kalır.
//   Tarayıcı F6 ile odağı sayfaya geri verince eski yerine (içerik) değil ilk bölgeye gider (Shift ile çıkıldıysa son
//   bölgeye): döngü üst çubuk → ray → ağaç → içerik → tarayıcı → üst çubuk. Fareyle dönülürse dokunulmaz.
// - Ray ve menü ağacında hedef bulunulan sayfanın bağlantısı (yoksa menünün ilk bağlantısı); gizle/göster düğmesi değil.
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

const tabbable = (root: ParentNode, selector = TABBABLE) => [...root.querySelectorAll<HTMLElement>(selector)].find((el) => el.tabIndex >= 0 && visible(el));

// Menü bölgeleri (ray, ağaç): bulunulan sayfanın bağlantısı, yoksa menünün (nav) ilk öğesi
const MENU_REGIONS = new Set(['rail', 'tree']);

/** Bölgenin hedefine (menüde bulunulan sayfa, değilse ilk odaklanabilir öğe; yoksa bölgenin kendisi) odaklan */
export function focusRegion(region: HTMLElement) {
	const nav = MENU_REGIONS.has(region.dataset.slcRegion ?? '') ? region.querySelector('nav') : null;
	const first = (nav && (tabbable(nav, '[aria-current="page"]') ?? tabbable(nav))) ?? tabbable(region);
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

// Son bölgeden sonra tarayıcıya bırakıldı: sayfaya dönünce gidilecek uç (F6: ilk bölge, Shift+F6: son bölge)
let handoff: 'first' | 'last' | null = null;

/** Pencere odağı geri aldı (tarayıcı çubuğundan F6). Fareyle dönüşte pointerdown önce gelir ve devri iptal eder. */
export function onWindowFocus() {
	if (!handoff) return;
	const edge = handoff;
	setTimeout(() => {
		if (handoff !== edge) return; // arada tıklama oldu
		handoff = null;
		const list = regions();
		const target = edge === 'first' ? list[0] : list.at(-1);
		if (target && !modalOpen()) focusRegion(target);
	});
}

/** Tıklama ya da başka bir tuş: tarayıcıya devir geçersiz */
export const clearHandoff = () => (handoff = null);

/** F6 / Shift+F6. İşlenirse true (preventDefault yapılmıştır); son bölgeden sonra false: tarayıcıya bırakılır. */
export function cycleRegions(e: KeyboardEvent): boolean {
	if (e.key !== 'F6' || e.ctrlKey || e.metaKey || e.altKey || modalOpen()) return false;
	const list = regions();
	if (list.length === 0) return false;
	const current = list.findIndex((region) => region.contains(document.activeElement));
	const next = current === -1 ? (e.shiftKey ? list.length - 1 : 0) : current + (e.shiftKey ? -1 : 1);
	if (next < 0 || next >= list.length) {
		handoff = e.shiftKey ? 'last' : 'first';
		return false;
	}
	handoff = null;
	e.preventDefault();
	focusRegion(list[next]);
	return true;
}
