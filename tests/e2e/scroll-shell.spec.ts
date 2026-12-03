import { test, expect } from '@playwright/test';
import { NO_SESSION } from './helpers/session';

// Sayfa kaydırması: site ve giriş belgeyle (window) kaydırır (mobilde aşağı çekip yenileme, adres çubuğunun gizlenmesi,
// geri/ileride kaydırma konumu); uygulama kabuğu tam ekran, belge kaydırılmaz. Kabukta yenileme üst çubuktaki düğmeyle.

const mobile = { width: 390, height: 700 };

test.describe('oturum yok', () => {
	test.use({ storageState: NO_SESSION, viewport: mobile });

	test('tanıtım sayfası belgeyle kaydırılır', async ({ page }) => {
		await page.goto('/');
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe('visible');
		await page.mouse.wheel(0, 800);
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	});

	test('giriş sayfası belgeyle kaydırılır', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 400 });
		await page.goto('/login');
		await expect(page.getByRole('heading', { name: 'Giriş yap' })).toBeVisible();
		await page.mouse.wheel(0, 400);
		await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
	});
});

test.describe('uygulama kabuğu', () => {
	test.use({ viewport: mobile });

	test('belge kaydırılmaz; kabuk görünüm yüksekliğinde', async ({ page }) => {
		await page.goto('/app');
		await expect(page.getByTestId('app-refresh')).toBeVisible();
		expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe('hidden');
		const box = await page.locator('.slc-app-shell').boundingBox();
		expect(box?.height).toBe(mobile.height);
		await page.mouse.wheel(0, 800);
		expect(await page.evaluate(() => window.scrollY)).toBe(0);
	});

	test('Yenile düğmesi sayfayı tam yenilemeden verileri yeniden çeker', async ({ page }) => {
		await page.goto('/app');
		const button = page.getByTestId('app-refresh');
		await expect(button).toHaveAccessibleName('Yenile');
		// Tam yenilemede bu işaret kaybolur
		await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));
		const request = page.waitForRequest((r) => r.url().includes('/_app/remote/') || r.url().includes('__data.json'));
		await button.click();
		await request;
		await expect(button).not.toHaveAttribute('aria-busy', 'true');
		expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
	});
});
