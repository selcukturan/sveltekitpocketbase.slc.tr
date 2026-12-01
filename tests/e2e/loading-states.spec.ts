import { test, expect } from '@playwright/test';

// Yükleme durumları: beklenen veri gelene kadar yerinde bir gösterge durur, içerik gelince aynı yere oturur (yanıp sönme,
// düzen kayması yok). Yanıtlar yapay olarak geciktirilir.
const delay = (ms: number) => async (route: import('@playwright/test').Route) => {
	await new Promise((resolve) => setTimeout(resolve, ms));
	await route.continue();
};

test('üst çubuk: kullanıcı bilgisi gelene kadar avatar yerinde iskelet, sonra aynı yerde avatar', async ({ page }) => {
	await page.route(/\/_app\/remote\/[^?]*getUser/, delay(1500));
	await page.goto('/app');
	const banner = page.getByRole('banner');
	const skeleton = banner.getByTestId('user-menu-skeleton');
	await expect(skeleton).toBeVisible();
	await expect(banner.getByRole('button', { name: 'Kullanıcı menüsü' })).toHaveCount(0);
	const before = (await skeleton.boundingBox())!;

	const avatar = banner.getByRole('button', { name: 'Kullanıcı menüsü' });
	await expect(avatar).toBeVisible();
	await expect(skeleton).toHaveCount(0);
	const after = (await avatar.boundingBox())!;
	expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(1);
	expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(1);
});

test('kayıt drawer\'ı: kayıt yüklenirken içerikte ortalanmış spinner (metin değil), sonra form', async ({ page }) => {
	await page.goto('/app/grapes/crud/simple');
	const actions = page.getByRole('grid').locator('[data-slc-table-datacell][data-row="0"][data-col="1"]');
	await expect(actions).toBeVisible();
	await page.route(/\/_app\/remote\/[^?]*getOne/, delay(1500));
	await actions.getByRole('button', { name: 'Güncelle' }).click();
	const dialog = page.locator('dialog[open]');
	const spinner = dialog.getByRole('status').filter({ hasText: 'Yükleniyor' });
	await expect(spinner).toBeVisible();
	await expect(dialog.getByText('Yükleniyor...', { exact: true })).toBeVisible(); // ekran okuyucu metni (sr-only)
	// Ortada: halkanın merkezi içerik alanının (main) merkezinde. Drawer kayarak açılır: ikisi aynı anda ölçülür.
	const offset = await dialog.evaluate((el) => {
		const main = el.querySelector('main')!.getBoundingClientRect();
		const ring = el.querySelector('[data-slc-spinner] span[aria-hidden="true"]')!.getBoundingClientRect();
		return { x: ring.x + ring.width / 2 - (main.x + main.width / 2), y: ring.y + ring.height / 2 - (main.y + main.height / 2) };
	});
	expect(Math.abs(offset.x)).toBeLessThanOrEqual(2);
	expect(Math.abs(offset.y)).toBeLessThanOrEqual(2);

	await expect(dialog.getByLabel('Metin (Gerekli)')).toBeVisible({ timeout: 10_000 });
	await expect(spinner).toHaveCount(0);
});
