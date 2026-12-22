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

test("kayıt drawer'ı: kayıt yüklenirken içerikte ortalanmış spinner (metin değil), sonra form", async ({ page }) => {
	await page.goto('/app/data-table/crud/simple');
	const actions = page.getByRole('grid').locator('[data-slc-table-datacell][data-row="0"][data-col="1"]');
	await expect(actions).toBeVisible();
	await page.route(/\/_app\/remote\/[^?]*getOne/, delay(1500));
	await actions.getByRole('button', { name: 'Güncelle' }).click();
	const dialog = page.locator('dialog[open]');
	const spinner = dialog.getByRole('status').filter({ hasText: 'Yükleniyor' });
	await expect(spinner).toBeVisible();
	await expect(dialog.getByText('Yükleniyor...', { exact: true })).toBeVisible(); // ekran okuyucu metni (sr-only)
	// Ortada: halkanın merkezi içerik alanının merkezinde. Drawer kayarak açılır: ikisi aynı anda ölçülür.
	const offset = await dialog.evaluate((el) => {
		const main = el.querySelector('[data-slc-drawer-content]')!.getBoundingClientRect();
		const ring = el.querySelector('[data-slc-spinner] span[aria-hidden="true"]')!.getBoundingClientRect();
		return { x: ring.x + ring.width / 2 - (main.x + main.width / 2), y: ring.y + ring.height / 2 - (main.y + main.height / 2) };
	});
	expect(Math.abs(offset.x)).toBeLessThanOrEqual(2);
	expect(Math.abs(offset.y)).toBeLessThanOrEqual(2);

	await expect(dialog.getByLabel('Metin (Gerekli)')).toBeVisible({ timeout: 10_000 });
	await expect(spinner).toHaveCount(0);
});

test('üst çubuk: yetkiler gelene kadar yenile, bildirimler ve dil yerinde iskelet, sonra aynı yerlerde düğmeler', async ({ page }) => {
	await page.route(/\/_app\/remote\/[^?]*getMyAccess/, delay(1500));
	await page.goto('/app');
	const banner = page.getByRole('banner');
	const names = ['refresh', 'notifications', 'language'] as const;
	for (const name of names) await expect(banner.getByTestId(`header-skeleton-${name}`)).toBeVisible();
	await expect(banner.getByRole('button', { name: 'Yenile' })).toHaveCount(0);
	const boxes = await Promise.all(names.map(async (name) => (await banner.getByTestId(`header-skeleton-${name}`).boundingBox())!));
	const theme = banner.getByRole('button', { name: 'Temayı Değiştir' });
	const themeBefore = (await theme.boundingBox())!;

	const buttons = [
		banner.getByRole('button', { name: 'Yenile' }),
		banner.getByRole('button', { name: /Bildirimler/ }).first(),
		banner.getByRole('button', { name: 'Dil: Türkçe' })
	];
	for (const button of buttons) await expect(button).toBeVisible();
	for (const name of names) await expect(banner.getByTestId(`header-skeleton-${name}`)).toHaveCount(0);
	// Düzen kaymaz: düğmeler iskeletlerin yerinde, tema düğmesi yerinde
	for (const [i, button] of buttons.entries()) expect(Math.abs((await button.boundingBox())!.x - boxes[i].x)).toBeLessThanOrEqual(1);
	expect(Math.abs((await theme.boundingBox())!.x - themeBefore.x)).toBeLessThanOrEqual(1);
});

test("kayıt drawer'ı: kaydedilirken gönder düğmesinde dönen halka, düğme pasif; yanıt gelince eski haline döner", async ({ page }) => {
	await page.goto('/app/data-table/crud/simple');
	const actions = page.getByRole('grid').locator('[data-slc-table-datacell][data-row="0"][data-col="1"]');
	await expect(actions).toBeVisible();
	await actions.getByRole('button', { name: 'Güncelle' }).click();
	const dialog = page.locator('dialog[open]');
	const text = dialog.getByLabel('Metin (Gerekli)');
	await expect(text).toBeVisible({ timeout: 10_000 });
	await text.fill(`${await text.inputValue()} x`);

	// Kayıt sunucuya ulaşmaz: istek bekletilir, sonra kesilir (veritabanı değişmez)
	await page.route(/updateForm/, async (route) => {
		if (route.request().method() !== 'POST') return route.continue();
		await new Promise((resolve) => setTimeout(resolve, 1500));
		await route.abort();
	});
	const submit = dialog.getByRole('button', { name: 'Güncelle', exact: true });
	await expect(submit.locator('svg.animate-spin')).toHaveCount(0);
	await submit.click();
	await expect(submit).toHaveAttribute('aria-busy', 'true');
	await expect(submit).toBeDisabled();
	await expect(submit.locator('svg.animate-spin')).toBeVisible();

	await expect(submit).not.toHaveAttribute('aria-busy');
	await expect(submit.locator('svg.animate-spin')).toHaveCount(0);
});
