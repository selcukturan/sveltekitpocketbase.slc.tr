import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Öğenin ipucu (tooltip attachment; native title yerine): fare dışarıdan öğenin üzerine getirilir, tek tooltip öğesi
 * (#slc-tooltip) beklenen metni gösterir.
 */
export async function expectTooltip(page: Page, target: Locator, text: string | RegExp) {
	await page.mouse.move(0, 0);
	await target.hover();
	await expect(page.locator('#slc-tooltip')).toHaveText(text);
	await page.mouse.move(0, 0);
}
