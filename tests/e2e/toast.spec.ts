import { test, expect, type Page } from '@playwright/test';

// Toast (src/lib/components/ui/toast): süre ve duraklatma, aynı id ile güncelleme, eylem düğmeli toast'ın kalıcılığı,
// ekran okuyucu duyurusu. Zaman sahte saatle ilerletilir (page.clock).
const URL = '/app/developments/components/toast';
const pageSection = (page: Page) => page.getByRole('region', { name: "Sayfa toast'u" });
const toasts = (page: Page) => page.locator('[data-slc-toaster="page-toaster"] [data-slc-toast]');

test.beforeEach(async ({ page }) => {
	await page.clock.install();
	await page.goto(URL);
	await expect(pageSection(page)).toBeVisible();
});

test('başarı 4 sn sonra kapanır; fare üstündeyken ve sekme arka plandayken süre durur', async ({ page }) => {
	await pageSection(page).getByRole('button', { name: 'Başarılı', exact: true }).click();
	await expect(toasts(page)).toHaveCount(1);

	// Fare üstünde: süre dolsa da kapanmaz
	await toasts(page).hover();
	await page.clock.runFor(10_000);
	await expect(toasts(page)).toHaveCount(1);
	await page.mouse.move(0, 0);

	// Sekme arka planda: durur; öne gelince kalan süre işler
	await page.evaluate(() => {
		Object.defineProperty(document, 'hidden', { value: true, configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
	});
	await page.clock.runFor(10_000);
	await expect(toasts(page)).toHaveCount(1);
	await page.evaluate(() => {
		Object.defineProperty(document, 'hidden', { value: false, configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
	});
	await page.clock.runFor(4_500);
	await expect(toasts(page)).toHaveCount(0);
});

test('klavye odağı toast içindeyken süre durur', async ({ page }) => {
	await pageSection(page).getByRole('button', { name: 'Başarılı', exact: true }).click();
	await toasts(page).getByRole('button', { name: 'Kapat' }).focus();
	await page.clock.runFor(10_000);
	await expect(toasts(page)).toHaveCount(1);
	await page.locator('body').focus();
	await pageSection(page).getByRole('button', { name: 'Başarılı', exact: true }).focus(); // odak toast dışına
	await page.clock.runFor(4_500);
	await expect(toasts(page)).toHaveCount(0);
});

test('eylem düğmeli toast kendiliğinden kapanmaz; eylem kapatır', async ({ page }) => {
	await pageSection(page).getByRole('button', { name: 'Eylem düğmeli' }).click();
	await page.clock.runFor(60_000);
	await expect(toasts(page)).toHaveCount(1);
	await toasts(page).getByRole('button', { name: 'Kapat' }).first().click();
	await expect(toasts(page)).toHaveCount(0);
});

test('aynı id ile eklenen toast yenisini açmaz, yerinde güncellenir', async ({ page }) => {
	const button = pageSection(page).getByRole('button', { name: 'Aynı id ile güncelle' });
	await button.click();
	await button.click();
	await button.click();
	await expect(toasts(page)).toHaveCount(1);
	await expect(toasts(page)).toContainText('3. güncelleme');
});

test('ekran okuyucu: duyuru canlı bölgede; hatalar öncelikli bölgede', async ({ page }) => {
	const polite = page.locator('[aria-live="polite"]').filter({ hasText: /./ });
	const assertive = page.locator('[aria-live="assertive"]');
	await pageSection(page).getByRole('button', { name: 'Bilgi', exact: true }).click();
	await page.clock.runFor(50);
	await expect(polite.filter({ hasText: 'Bilgi. Örnek bildirim metni.' })).toHaveCount(1);
	await pageSection(page).getByRole('button', { name: 'Hata', exact: true }).click();
	await page.clock.runFor(50);
	await expect(assertive.filter({ hasText: 'Hata. Örnek bildirim metni.' })).toHaveCount(1);
	// Görünür toast'ların kendisi canlı bölge değil (metin iki kez okunmasın)
	await expect(toasts(page).and(page.locator('[role="status"], [role="alert"], [aria-live]'))).toHaveCount(0);
});
