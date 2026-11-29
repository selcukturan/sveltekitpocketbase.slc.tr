import type { Page } from '@playwright/test';

/**
 * Görünür toast (metinle süzülür). Toast metni ekran okuyucu için gizli canlı bölgede de bulunur; sayfa genelinde
 * getByText iki öğe bulur. Bu yüzden toast denetimleri buradan yapılır.
 */
export const toast = (page: Page, text?: string | RegExp) => {
	const all = page.locator('[data-slc-toast]');
	return text === undefined ? all : all.filter({ hasText: text });
};
