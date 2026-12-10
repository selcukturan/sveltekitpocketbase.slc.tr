import { test, expect } from '@playwright/test';
import { NO_SESSION, prefCookie, setPreference } from './helpers/session';

// SSR: tanıtım (/) ve giriş (/login) sunucuda çizilir; uygulama (/app) yalnızca tarayıcıda (ssr = false,
// (app)/+layout.server.ts). Sunucu varsayılan dilde (en) çizer; tarayıcıdaki tercih (testlerde tr) hidrasyonda uygulanır.
test.use({ storageState: NO_SESSION });

const PAGES = [
	{ path: '/', turkish: 'Bir sonraki web uygulamanız için sağlam bir başlangıç', english: 'A solid starting point for your next web application' },
	{ path: '/login', turkish: 'Merhaba, Hoş Geldiniz', english: 'Hello, Welcome' }
];

test('tanıtım ve giriş sayfaları sunucuda içerikle (tercih yoksa varsayılan dil: en) gelir; uygulama gelmez', async ({ browser }) => {
	const context = await browser.newContext({ storageState: { cookies: [], origins: [] } }); // dil çerezi yok
	const request = context.request;
	for (const { path, english } of PAGES) {
		const html = await (await request.get(path)).text();
		expect(html, path).toContain(english);
		expect(html, path).toContain('<html lang="en"');
	}
	// /app oturumsuz: sunucu uygulamayı çizmez, doğrudan girişe yönlendirir (hooks.server.ts)
	const app = await request.get('/app', { maxRedirects: 0 });
	expect(app.status()).toBe(302);
	expect(await app.text()).not.toContain('<main');
	await context.close();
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

test('tercih yoksa varsayılan dil (en); çerezdeki tercih (tr) sunucuda uygulanır: ilk HTML de Türkçe, sıçrama yok', async ({ browser }) => {
	const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
	const page = await context.newPage();
	for (const { path, english } of PAGES) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(english);
		await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	}
	await setPreference(context, 'slc_lang', 'tr');
	for (const { path, turkish } of PAGES) {
		// Sunucunun HTML'i tercih edilen dilde (önceden tercih localStorage'daydı, sunucu varsayılanla çiziyordu)
		const html = await (await context.request.get(path)).text();
		expect(html, path).toContain(turkish);
		expect(html, path).toContain('<html lang="tr"');
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(turkish);
	}
	await context.close();
});

test('tema tercihi (çerez) sunucuda uygulanır: koyu temada <html class="dark"> HTML ile gelir; dil düğmesi çereze yazar', async ({ browser }) => {
	const context = await browser.newContext({ storageState: NO_SESSION });
	await setPreference(context, 'slc_theme', 'dark');
	expect(await (await context.request.get('/login')).text()).toContain('<html lang="tr" class="dark"');

	// Tarayıcıda seçilen dil çereze yazılır; sonraki yüklemede sunucu o dille çizer
	const page = await context.newPage();
	await page.goto('/login');
	await page.waitForLoadState('networkidle'); // SSR sayfası: düğme hidrasyondan sonra çalışır
	await page.getByRole('button', { name: 'İngilizceye geç' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Welcome');
	expect((await context.cookies()).find((c) => c.name === 'slc_lang')?.value).toBe('en');
	expect(await (await context.request.get('/login')).text()).toContain('Hello, Welcome');
	await context.close();
});

test('giriş: JS yüklenmeden yazılan bilgiler hidrasyonda kaybolmaz (alanlar sunucudaki demo değerine dönmez)', async ({ browser }) => {
	// Sunucu varsayılan dilde (en) çizer; tercih de en: etiketler hidrasyondan önce ve sonra aynı
	const context = await browser.newContext({ storageState: { cookies: [prefCookie('slc_lang', 'en')], origins: [] } });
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

test('tema düğmesi ilk çizimden itibaren doğru ikonu gösterir (sonradan güneşten aya dönmez)', async ({ browser }) => {
	const icon = (page: import('@playwright/test').Page, which: 'light' | 'dark') => page.getByRole('button', { name: 'Temayı Değiştir' }).locator(`.theme-icon-${which}`);
	// JS kapalı: yalnızca sunucunun HTML'i (hidrasyon yok)
	for (const [theme, shown, hidden] of [
		['dark', 'dark', 'light'],
		['light', 'light', 'dark']
	] as const) {
		const context = await browser.newContext({ javaScriptEnabled: false, storageState: NO_SESSION });
		await setPreference(context, 'slc_theme', theme);
		const page = await context.newPage();
		for (const path of ['/', '/login']) {
			await page.goto(path);
			await expect(icon(page, shown), `${path} ${theme}`).toBeVisible();
			await expect(icon(page, hidden), `${path} ${theme}`).toBeHidden();
		}
		await context.close();
	}
	// 'system' + işletim sistemi koyu: sunucu bilemez, app.html betiği boyamadan önce çözer
	const context = await browser.newContext({ storageState: NO_SESSION, colorScheme: 'dark' });
	await setPreference(context, 'slc_theme', 'system');
	const page = await context.newPage();
	await page.goto('/login', { waitUntil: 'domcontentloaded' });
	await expect(icon(page, 'dark')).toBeVisible();
	await expect(icon(page, 'light')).toBeHidden();
	await context.close();
});
