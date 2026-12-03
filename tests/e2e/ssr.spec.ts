import { test, expect } from '@playwright/test';

// SSR: tanıtım (/) ve giriş (/login) sunucuda çizilir; uygulama (/app) yalnızca tarayıcıda (ssr = false,
// (app)/+layout.server.ts). Sunucu varsayılan dilde çizer; tarayıcıdaki tercih hidrasyonda uygulanır.
test.use({ storageState: { cookies: [], origins: [] } });

const PAGES = [
	{ path: '/', heading: 'Bir sonraki web uygulamanız için sağlam bir başlangıç', english: 'A solid starting point for your next web application' },
	{ path: '/login', heading: 'Merhaba, Hoş Geldiniz', english: 'Hello, Welcome' }
];

test('tanıtım ve giriş sayfaları sunucuda içerikle gelir; uygulama gelmez', async ({ request }) => {
	for (const { path, heading } of PAGES) {
		const html = await (await request.get(path)).text();
		expect(html, path).toContain(heading);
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
	for (const { path, heading } of PAGES) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
	}
	await page.getByLabel('E-posta').fill('x@y.z'); // giriş formu hidrasyondan sonra çalışır
	await expect(page.getByLabel('E-posta')).toHaveValue('x@y.z');
	expect(errors).toEqual([]);
});

test('tarayıcıdaki dil tercihi (en) sunucunun varsayılanını (tr) hidrasyonda ezer', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('slc:lang', 'en'));
	for (const { path, english } of PAGES) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(english);
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	}
});

test('giriş: JS yüklenmeden yazılan bilgiler hidrasyonda kaybolmaz (alanlar sunucudaki demo değerine dönmez)', async ({ page }) => {
	// Betikler bekletilir: sayfa sunucudan gelir, kullanıcı yazar, sonra hidrasyon olur
	let release!: () => void;
	const gate = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/*', async (route) => {
		if (route.request().resourceType() === 'script') await gate;
		await route.continue();
	});
	await page.goto('/login', { waitUntil: 'commit' });
	await page.getByLabel('E-posta').fill('yazilan@ornek.tr');
	await page.getByLabel('Şifre').fill('yazilan-sifre');
	release();
	await page.waitForLoadState('networkidle');
	await expect(page.getByLabel('E-posta')).toHaveValue('yazilan@ornek.tr');
	await expect(page.getByLabel('Şifre')).toHaveValue('yazilan-sifre');

	// Gönderim yazılanla yapılır (demo bilgileriyle değil): bu kullanıcı yok, hata formda
	await page.getByRole('button', { name: 'Giriş' }).click();
	await expect(page.getByRole('alert').filter({ hasText: 'E-posta veya şifre hatalı!' })).toBeVisible();
	await expect(page.getByLabel('E-posta')).toHaveValue('yazilan@ornek.tr');
});
