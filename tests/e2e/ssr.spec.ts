import { test, expect } from '@playwright/test';
import { NO_SESSION, setPreference } from './helpers/session';

// SSR: tanıtım (/) sunucuda çizilir; giriş (/login) ve uygulama (/app) yalnızca tarayıcıda (ssr = false). Dil ve tema her
// sayfada sunucuda <html>'e yazılır (hooks.server.ts): ssr kapalı sayfanın kabuğu da tercih edilen dil ve temayla gelir.
test.use({ storageState: NO_SESSION });

const SITE = { path: '/', turkish: 'Bir sonraki web uygulamanız için sağlam bir başlangıç', english: 'A solid starting point for your next web application' };
const LOGIN = { path: '/login', turkish: 'Merhaba, Hoş Geldiniz', english: 'Hello, Welcome' };
const PAGES = [SITE, LOGIN];

test('tanıtım sayfası sunucuda içerikle (tercih yoksa varsayılan dil: en) gelir; giriş yalnızca kabuk; uygulama gelmez', async ({ browser }) => {
	const context = await browser.newContext({ storageState: { cookies: [], origins: [] } }); // dil çerezi yok
	const request = context.request;
	const site = await (await request.get(SITE.path)).text();
	expect(site).toContain(SITE.english);
	expect(site).toContain('<html lang="en"');
	// Giriş ssr = false: içerik tarayıcıda; kabuk yine dili taşır
	const login = await (await request.get(LOGIN.path)).text();
	expect(login).not.toContain(LOGIN.english);
	expect(login).toContain('<html lang="en"');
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
		if (path === SITE.path) expect(html, path).toContain(turkish); // giriş ssr = false: içerik tarayıcıda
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
	await page.getByRole('button', { name: 'İngilizceye geç' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Welcome');
	expect((await context.cookies()).find((c) => c.name === 'slc_lang')?.value).toBe('en');
	expect(await (await context.request.get('/login')).text()).toContain('<html lang="en" class="dark"');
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
		for (const path of ['/']) {
			// Giriş ssr = false: JS'siz düğme yok; temayı <html class> taşır (yukarıdaki test)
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
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	await expect(icon(page, 'dark')).toBeVisible();
	await expect(icon(page, 'light')).toBeHidden();
	await context.close();
});
