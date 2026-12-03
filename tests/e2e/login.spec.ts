import { test, expect, type Page } from '@playwright/test';
import { NO_SESSION } from './helpers/session';

// Giriş hataları: hatalı bilgi sunucuda invalid() ile form geneli hata olur (500 ya da hata sayfası değil;
// guarded.remote.ts → login). Giriş sayfası SSR: JS yüklenmeden gönderilse de form mesajla yeniden çizilir.
test.use({ storageState: NO_SESSION });

test('oturumsuz istek çerez yazmaz (hooks.server.ts yalnızca oturum değişince set-cookie gönderir)', async ({ request }) => {
	for (const path of ['/login', '/']) {
		const response = await request.get(path);
		expect(response.status()).toBe(200);
		expect(response.headers()['set-cookie'], path).toBeUndefined();
	}
});

async function submitWrongPassword(page: Page) {
	await page.getByLabel('E-posta').fill('demo@slc.tr');
	await page.getByLabel('Şifre').fill('yanlis-sifre-123');
	await page.getByRole('button', { name: 'Giriş' }).click();
}

test('hatalı şifre: formda "E-posta veya şifre hatalı" uyarısı, sayfa girişte kalır', async ({ page }) => {
	await page.goto('/login');
	await page.waitForLoadState('networkidle'); // hidrasyon bitsin (gönderim JS ile)
	await submitWrongPassword(page);
	await expect(page.getByRole('alert').filter({ hasText: 'E-posta veya şifre hatalı!' })).toBeVisible();
	await expect(page).toHaveURL(/\/login$/);
	await expect(page.getByLabel('E-posta')).toHaveValue('demo@slc.tr'); // e-posta korunur
});

test('JS olmadan (hidrasyondan önce) hatalı şifre: hata sayfası değil, formda uyarı (sunucunun dili: varsayılan en)', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, storageState: NO_SESSION });
	const page = await context.newPage();
	await page.goto('/login');
	await page.getByLabel('E-mail').fill('demo@slc.tr');
	await page.getByLabel('Password').fill('yanlis-sifre-123');
	await page.getByRole('button', { name: 'Login' }).click();
	await expect(page.getByRole('alert').filter({ hasText: 'E-mail or password is incorrect!' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Welcome');
	await context.close();
});
