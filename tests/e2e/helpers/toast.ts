import type { Page } from '@playwright/test';

/**
 * Görünür toast (metinle süzülür). Toast metni ekran okuyucu için gizli canlı bölgede de bulunur; sayfa genelinde
 * getByText iki öğe bulur. Bu yüzden toast denetimleri buradan yapılır.
 */
export const toast = (page: Page, text?: string | RegExp) => {
	const all = page.locator('[data-slc-toast]');
	return text === undefined ? all : all.filter({ hasText: text });
};

/**
 * Başka bir testin gönderdiği canlı bildirim toast'u ("Aç" eylemli) sağ üstte sayfa başlığındaki düğmeleri (ör.
 * "Filtreler") örtebilir; Playwright tıklamayı toast kaybolana kadar bekletir, test süresi dolar. Paralel testlerde
 * aynı kullanıcıya bildirim gidebildiği için bu testlerde böyle bir toast çıkınca gizlenir. "Kapat"a tıklanmaz: tıklama
 * açık bir panelin (ör. filtre paneli) dışına düşer ve paneli kapatır.
 */
export const dismissLiveNotifications = (page: Page) =>
	page.addLocatorHandler(toast(page).filter({ has: page.getByRole('button', { name: 'Aç', exact: true }) }), async (item) => {
		await item.evaluate((el) => ((el as HTMLElement).style.display = 'none'));
	});
