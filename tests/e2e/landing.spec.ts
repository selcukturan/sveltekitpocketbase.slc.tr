import { test, expect } from '@playwright/test';
import { NO_SESSION } from './helpers/session';

// Herkese açık tanıtım sayfası (/) ve giriş sayfasıyla bağlantısı.

test.describe('oturum yok', () => {
	test.use({ storageState: NO_SESSION });

	test('tanıtım sayfası açılır; "Demoyu dene" girişe, girişteki "Ana sayfaya dön" geri götürür', async ({ page }) => {
		await page.goto('/');
		await expect(page).toHaveURL(/\/$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bir sonraki web uygulamanız için sağlam bir başlangıç');
		await expect(page.getByRole('region', { name: 'Neler hazır geliyor?' }).getByRole('listitem')).toHaveCount(6);

		await page
			.getByRole('main')
			.getByRole('link', { name: /Demoyu dene/ })
			.first()
			.click();
		await expect(page).toHaveURL(/\/login$/);
		await expect(page.getByRole('heading', { name: 'Giriş yap' })).toBeVisible();

		await page.getByRole('link', { name: 'Ana sayfaya dön' }).click();
		await expect(page).toHaveURL(/\/$/);
	});
});

test('oturum açıkken tanıtım sayfası "Uygulamaya git" gösterir', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('link', { name: /Demoyu dene/ })).toHaveCount(0);
	await page
		.getByRole('main')
		.getByRole('link', { name: /Uygulamaya git/ })
		.first()
		.click();
	await expect(page).toHaveURL(/\/app$/);
});

// Paylaşım önizlemesi: botlar çerezsiz gelir ve JS çalıştırmaz; etiketler sunucunun çizdiği HTML'de, adresler mutlak.
test.describe('paylaşım önizlemesi (Open Graph, X kartı) ve robots.txt', () => {
	test.use({ storageState: NO_SESSION });

	const meta = (html: string, attr: 'property' | 'name', key: string) => html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1];

	test('tanıtım sayfasında tek description, mutlak adresli og etiketleri; görsel seçili dilde ve erişilebilir', async ({ request, baseURL }) => {
		const html = await (await request.get('/', { headers: { Cookie: 'slc_lang=en' } })).text();
		expect(html.match(/<meta name="description"/g)).toHaveLength(1);
		expect(meta(html, 'property', 'og:title')).toContain('SvelteKit + PocketBase starter');
		expect(meta(html, 'property', 'og:url')).toBe(`${baseURL}/`);
		expect(meta(html, 'name', 'twitter:card')).toBe('summary_large_image');
		const image = meta(html, 'property', 'og:image')!;
		expect(image).toBe(`${baseURL}/images/og/og-en.png`);
		const res = await request.get(image);
		expect(res.status()).toBe(200);
		expect(res.headers()['content-type']).toBe('image/png');

		const tr = await (await request.get('/', { headers: { Cookie: 'slc_lang=tr' } })).text();
		expect(meta(tr, 'property', 'og:image')).toBe(`${baseURL}/images/og/og-tr.png`);
		expect(meta(tr, 'property', 'og:locale')).toBe('tr_TR');
		expect(meta(tr, 'property', 'og:title')).toContain('başlangıç altyapısı');
	});

	test('robots.txt: tanıtım sayfası açık; uygulama, giriş ve çıkış kapalı', async ({ request }) => {
		const robots = await (await request.get('/robots.txt')).text();
		expect(robots).not.toMatch(/^Disallow: \/$/m);
		for (const path of ['/app', '/login', '/logout']) expect(robots).toMatch(new RegExp(`^Disallow: ${path}$`, 'm'));
	});
});

test('güvenlik başlıkları: CSP (nonce, frame-ancestors), nosniff, X-Frame-Options, Referrer-Policy; tema betiği nonce taşır', async ({ request }) => {
	for (const path of ['/', '/login']) {
		const res = await request.get(path);
		const h = res.headers();
		const csp = h['content-security-policy'];
		expect(csp, path).toMatch(/script-src 'self' 'nonce-[^']+'/);
		expect(csp, path).toContain("frame-ancestors 'none'");
		expect(csp, path).toContain("object-src 'none'");
		expect(h['x-content-type-options'], path).toBe('nosniff');
		expect(h['x-frame-options'], path).toBe('DENY');
		expect(h['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
		// app.html'deki satır içi tema betiği, başlıktaki nonce ile çalışır (yoksa CSP onu engeller)
		const nonce = csp.match(/'nonce-([^']+)'/)![1];
		expect(await res.text(), path).toContain(`<script nonce="${nonce}">`);
	}
});
