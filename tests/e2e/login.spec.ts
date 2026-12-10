import { test, expect, type Page } from '@playwright/test';
import { NO_SESSION } from './helpers/session';

// Giriş klasik form gönderimidir ((auth)/login/+page.server.ts → actions): hatalı bilgi fail() ile formda mesaj olur
// (500 ya da hata sayfası değil), başarıda /app'e tam sayfa yüklenir. Sayfa SSR: JS olmadan da çalışır.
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

test('JS olmadan (hidrasyondan önce) hatalı şifre: hata sayfası değil, formda uyarı (dil çerezdeki tercih: tr)', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, storageState: NO_SESSION });
	const page = await context.newPage();
	await page.goto('/login');
	await submitWrongPassword(page);
	await expect(page.getByRole('alert').filter({ hasText: 'E-posta veya şifre hatalı!' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Merhaba, Hoş Geldiniz');
	await context.close();
});

test("JS olmadan doğru bilgilerle giriş: /app'e yönlenir; oturum varken /login uygulamaya atar", async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, storageState: NO_SESSION });
	const page = await context.newPage();
	await page.goto('/login');
	await page.getByRole('button', { name: 'Giriş' }).click(); // demo bilgileri hazır dolu
	await expect(page).toHaveURL(/\/app$/);
	expect((await context.cookies()).some((c) => c.name === 'sess')).toBe(true);
	await page.goto('/login');
	await expect(page).toHaveURL(/\/app$/); // (auth)/+layout.server.ts
	await context.close();
});

test('form adresi sabit: adres çubuğunda başka bir yol kalsa da giriş çalışır', async ({ page }) => {
	await page.goto('/login');
	await page.waitForLoadState('networkidle');
	await page.evaluate(() => history.replaceState(history.state, '', '/app/settings')); // ileri/geri sonrası kalan adres gibi
	await page.getByRole('button', { name: 'Giriş' }).click();
	await expect(page).toHaveURL(/\/app$/);
});

test('oturumsuz uygulama sayfası sunucuda girişe yönlenir (boş uygulama kabuğu gönderilmez; hooks.server.ts)', async ({ request }) => {
	for (const path of ['/app', '/app/settings']) {
		const response = await request.get(path, { maxRedirects: 0 });
		expect(response.status(), path).toBe(302);
		expect(response.headers()['location'], path).toBe('/login');
	}
});
