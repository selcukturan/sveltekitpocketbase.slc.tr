import { test, expect, type Page } from '@playwright/test';
import { toast } from './helpers/toast';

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

test('görünür sınır: en fazla 3 toast, fazlası kuyrukta; biri kapanınca sıradaki çıkar', async ({ page }) => {
	await pageSection(page).getByRole('button', { name: '5 toast birden' }).click();
	await expect(toasts(page)).toHaveCount(3);
	await expect(toasts(page).first()).toContainText('1. toast');
	await toasts(page).first().getByRole('button', { name: 'Kapat' }).click();
	await expect(toasts(page)).toHaveCount(3);
	await expect(toasts(page).last()).toContainText('4. toast');
	await page.mouse.move(0, 0); // fare toast'un üstünde kalırsa süre durur
	await page.clock.runFor(30_000); // hepsi süresiyle kapanır, kuyruk boşalır
	await expect(toasts(page)).toHaveCount(0);
});

test('aynı mesaj tekrar gelince birleştirilir (sayaç)', async ({ page }) => {
	const info = pageSection(page).getByRole('button', { name: 'Bilgi', exact: true });
	await info.click();
	await info.click();
	await info.click();
	await expect(toasts(page)).toHaveCount(1);
	await expect(toasts(page).locator('[data-slc-toast-count]')).toHaveText('×3');
});

test('promise: yükleniyor, bitince aynı toast başarı ya da hata olur', async ({ page }) => {
	await pageSection(page).getByRole('button', { name: 'İşlem (promise)' }).click();
	await expect(toasts(page)).toHaveAttribute('data-slc-toast', 'loading');
	await expect(toasts(page)).toContainText('İşleniyor…');
	await page.clock.runFor(2_100);
	await expect(toasts(page)).toHaveCount(1);
	await expect(toasts(page)).toHaveAttribute('data-slc-toast', 'success');
	await expect(toasts(page)).toContainText('İşlem tamamlandı');

	await pageSection(page).getByRole('button', { name: 'Başarısız işlem' }).click();
	await page.clock.runFor(2_100);
	await expect(toast(page, 'İşlem başarısız')).toHaveAttribute('data-slc-toast', 'error');
});

test("promise: yükleniyor toast'u kapatılsa da sonuç yeni toast olarak gelir (hata gözden kaçmaz)", async ({ page }) => {
	await pageSection(page).getByRole('button', { name: 'Başarısız işlem' }).click();
	await expect(toasts(page)).toHaveAttribute('data-slc-toast', 'loading');
	await toasts(page).getByRole('button', { name: 'Kapat' }).click();
	await expect(toasts(page)).toHaveCount(0);
	await page.clock.runFor(2_100);
	await expect(toast(page, 'İşlem başarısız')).toHaveAttribute('data-slc-toast', 'error');
});

test('üst katman: modal diyalog açıkken toast diyaloğun üstünde ve tıklanabilir; diyalog kapanınca yerine döner', async ({ page }) => {
	await page.getByRole('region', { name: 'Diyalog açıkken' }).getByRole('button', { name: 'Diyaloğu aç' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: 'Toast göster' }).click();
	const item = toast(page).first();
	await expect(item).toBeVisible();

	// Diyaloğun içine taşınmış (inert değil) ve üstte: alanın ekran görüntüsü toast gizlenince değişir
	expect(await item.evaluate((el) => el.closest('dialog') !== null)).toBe(true);
	const clip = (await item.boundingBox())!;
	const shown = await page.screenshot({ clip });
	await item.evaluate((el) => ((el as HTMLElement).style.visibility = 'hidden'));
	const hidden = await page.screenshot({ clip });
	await item.evaluate((el) => ((el as HTMLElement).style.visibility = ''));
	expect(shown.equals(hidden)).toBe(false);

	// Eylem düğmesi çalışır (diyalog dışında kalsaydı inert olurdu)
	await item.getByRole('button', { name: 'Kapat' }).first().click();
	await expect(toast(page)).toHaveCount(0);

	// Diyalog kapanınca toaster diyalogdan çıkar
	await dialog.getByRole('button', { name: 'Kapat' }).click();
	await expect(dialog).toBeHidden();
	await expect.poll(() => page.locator('[data-slc-toaster="page-toaster"]').evaluate((el) => el.closest('dialog') === null)).toBe(true);
});

test("drawer toaster'ı birleştirmez: aynı bildirim her seferinde ayrı toast", async ({ page }) => {
	await page.goto('/app/developments/components/drawer');
	await page.getByRole('button', { name: 'Paneli aç' }).click();
	const drawer = page.getByRole('dialog');
	const button = drawer.getByRole('button', { name: 'Panel içinde bildirim' });
	await button.click();
	await button.click();
	await expect(drawer.locator('[data-slc-toast]')).toHaveCount(2);
	await expect(drawer.locator('[data-slc-toast-count]')).toHaveCount(0);
});

test("konum: sayfa toast'u altta ortada, uygulama toast'u sağ üstte üst çubuğun altında", async ({ page }) => {
	// Giriş animasyonu (fly) olmadan ölçülür: hareketi azalt tercihinde toast doğrudan yerinde
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.reload();
	const viewport = page.viewportSize()!;
	await pageSection(page).getByRole('button', { name: 'Bilgi', exact: true }).click();
	await page.getByRole('region', { name: "Uygulama toast'u" }).getByRole('button', { name: 'Bilgi', exact: true }).click();

	const pageBox = (await toasts(page).boundingBox())!;
	expect(Math.abs(pageBox.x + pageBox.width / 2 - viewport.width / 2)).toBeLessThan(2);
	expect(pageBox.y + pageBox.height).toBeGreaterThan(viewport.height - 40);

	const appBox = (await page.locator('[data-slc-toaster="app-toaster"] [data-slc-toast]').boundingBox())!;
	const headerBox = (await page.getByRole('banner').boundingBox())!;
	expect(appBox.x + appBox.width).toBeGreaterThan(viewport.width - 40);
	expect(appBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height); // zil ve menü açık kalır
});
