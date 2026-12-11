import { test, expect, type Page } from '@playwright/test';
import { NO_SESSION } from './helpers/session';

// Giriş form action'ı ((auth)/login/+page.server.ts), sayfa enhance ile gönderir: hatalı bilgi fail() ile formda mesaj
// olur (500 ya da hata sayfası değil), başarıda /app'e tam sayfa yüklenir (istemci içi geçiş değil). Sayfa ssr = false.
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

test("doğru bilgilerle giriş: /app'e tam sayfa yüklemesiyle gider (önceki kullanıcının sorguları kalmaz); oturum varken /login uygulamaya atar", async ({
	page,
	context
}) => {
	await page.goto('/login');
	await page.waitForLoadState('networkidle');
	const documents: string[] = [];
	page.on('request', (r) => {
		if (r.resourceType() === 'document') documents.push(r.url());
	});
	await page.getByRole('button', { name: 'Giriş' }).click(); // demo bilgileri hazır dolu
	await expect(page).toHaveURL(/\/app$/);
	await expect.poll(() => documents.some((u) => u.endsWith('/app'))).toBe(true); // goto değil, location.assign
	expect((await context.cookies()).some((c) => c.name === process.env.SESSION_COOKIE)).toBe(true);
	await page.goto('/login');
	await expect(page).toHaveURL(/\/app$/); // (auth)/+layout.server.ts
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
