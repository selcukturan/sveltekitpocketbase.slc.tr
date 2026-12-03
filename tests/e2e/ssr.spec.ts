import { test, expect } from '@playwright/test';
import { NO_SESSION, ORIGIN } from './helpers/session';

// SSR: tanıtım (/) ve giriş (/login) sunucuda çizilir; uygulama (/app) yalnızca tarayıcıda (ssr = false,
// (app)/+layout.server.ts). Sunucu varsayılan dilde (en) çizer; tarayıcıdaki tercih (testlerde tr) hidrasyonda uygulanır.
test.use({ storageState: NO_SESSION });

const PAGES = [
	{ path: '/', turkish: 'Bir sonraki web uygulamanız için sağlam bir başlangıç', english: 'A solid starting point for your next web application' },
	{ path: '/login', turkish: 'Merhaba, Hoş Geldiniz', english: 'Hello, Welcome' }
];

test('tanıtım ve giriş sayfaları sunucuda içerikle (varsayılan dil: en) gelir; uygulama gelmez', async ({ request }) => {
	for (const { path, english } of PAGES) {
		const html = await (await request.get(path)).text();
		expect(html, path).toContain(english);
		expect(html, path).toContain('<html lang="en"');
	}
	// /app oturumsuz: sunucu yalnızca kabuğu döner (içerik tarayıcıda, yönlendirme orada)
	expect(await (await request.get('/app')).text()).not.toContain('<main');
});

test('hidrasyonda konsol hatası yok; sayfa etkileşimli', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	page.on('console', (m) => {
		if (m.type() === 'error' || /hydration/i.test(m.text())) errors.push(m.text());
	});
	for (const { path, turkish } of PAGES) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(turkish); // tarayıcıdaki tercih (tr)
	}
	await page.getByLabel('E-posta').fill('x@y.z'); // giriş formu hidrasyondan sonra çalışır
	await expect(page.getByLabel('E-posta')).toHaveValue('x@y.z');
	expect(errors).toEqual([]);
});

test('tercih yoksa varsayılan dil (en); tarayıcıdaki tercih (tr) onu hidrasyonda ezer', async ({ browser }) => {
	const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
	const page = await context.newPage();
	for (const { path, english } of PAGES) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(english);
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	}
	await page.evaluate(() => localStorage.setItem('slc:lang', 'tr'));
	for (const { path, turkish } of PAGES) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(turkish);
		await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
	}
	await context.close();
});

test('giriş: JS yüklenmeden yazılan bilgiler hidrasyonda kaybolmaz (alanlar sunucudaki demo değerine dönmez)', async ({ browser }) => {
	// Sunucu varsayılan dilde (en) çizer; tercih de en: etiketler hidrasyondan önce ve sonra aynı
	const context = await browser.newContext({ storageState: { cookies: [], origins: [{ origin: ORIGIN, localStorage: [{ name: 'slc:lang', value: 'en' }] }] } });
	const page = await context.newPage();
	// Betikler bekletilir: sayfa sunucudan gelir, kullanıcı yazar, sonra hidrasyon olur
	let release!: () => void;
	const gate = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await gate;
		await route.continue();
	});
	await page.goto('/login', { waitUntil: 'commit' });
	await page.getByLabel('E-mail').fill('yazilan@ornek.tr');
	await page.getByLabel('Password').fill('yazilan-sifre');
	release();
	await page.waitForLoadState('networkidle');
	await expect(page.getByLabel('E-mail')).toHaveValue('yazilan@ornek.tr');
	await expect(page.getByLabel('Password')).toHaveValue('yazilan-sifre');

	// Gönderim yazılanla yapılır (demo bilgileriyle değil): bu kullanıcı yok, hata formda
	await page.getByRole('button', { name: 'Login' }).click();
	await expect(page.getByRole('alert').filter({ hasText: 'E-mail or password is incorrect!' })).toBeVisible();
	await expect(page.getByLabel('E-mail')).toHaveValue('yazilan@ornek.tr');
	await context.close();
});
