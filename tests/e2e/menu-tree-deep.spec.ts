import { test, expect, type Page } from '@playwright/test';

// Derin menü ağacı: Geliştirme → Ağaç Örneği (migration 1757107394_initial_acl) dört seviye iç içe grup. Modülün altındaki grup
// bölüm başlığıdır; iç içe gruplar menü öğesi gibi çizilir (ok solda), alt öğeleri girintili ve sol çizgilidir.
const DEEP = '/app/developments/tree/l2/l3/l4/a';
const tree = (page: Page) => page.getByRole('navigation', { name: 'Geliştirme', exact: true });
const group = (page: Page, name: string) => tree(page).getByRole('button', { name, exact: true });
const link = (page: Page, name: string) => tree(page).getByRole('link', { name, exact: true });

/** Öğenin metninin (ikon/ok sonrası) soldan konumu */
const textX = (page: Page, name: string, role: 'link' | 'button') =>
	tree(page)
		.getByRole(role, { name, exact: true })
		.evaluate((el) => {
			const span = [...el.querySelectorAll('span')].find((s) => s.textContent?.trim() && !s.querySelector('svg'))!;
			return span.getBoundingClientRect().left;
		});

test.beforeEach(async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 1100 });
});

test('dördüncü seviyedeki sayfa: üst grupların hepsi açık, sayfa işaretli, konum çubuğu tam yol, başlık menüden', async ({ page }) => {
	await page.goto(DEEP);
	for (const name of ['Ağaç Örneği', 'Seviye 2', 'Seviye 3', 'Seviye 4']) await expect(group(page, name)).toHaveAttribute('aria-expanded', 'true');
	await expect(link(page, 'Sayfa A')).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('navigation', { name: 'Konum' }).getByRole('listitem')).toHaveText([
		'Geliştirme',
		'Ağaç Örneği',
		'Seviye 2',
		'Seviye 3',
		'Seviye 4',
		'Sayfa A'
	]);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sayfa A');
});

test('görünüm: bölüm başlığı kalın; iç içe grup menü öğesi gibi (kardeş sayfayla aynı hizada); her seviye girintili, kesik sol çizgili', async ({ page }) => {
	await page.goto(DEEP);
	await expect(link(page, 'Sayfa A')).toBeVisible();
	const weight = (name: string) => group(page, name).evaluate((el) => Number(getComputedStyle(el).fontWeight));
	expect(await weight('Ağaç Örneği')).toBeGreaterThanOrEqual(600); // bölüm başlığı
	expect(await weight('Seviye 2')).toBeLessThan(600); // menü öğesi
	// İç içe grubun yazısı kardeş sayfanın yazısıyla aynı hizada (ok, ikon sütununda)
	for (const [groupName, sibling] of [
		['Seviye 2', 'Örnek Sayfa (1)'],
		['Seviye 3', 'Örnek Sayfa (2)'],
		['Seviye 4', 'Örnek Sayfa (3)']
	]) {
		expect(Math.abs((await textX(page, groupName, 'button')) - (await textX(page, sibling, 'link')))).toBeLessThanOrEqual(1);
	}
	// Her seviye bir öncekinden sağda; aynı seviyedeki öğeler aynı hizada
	const levels = [
		await textX(page, 'Örnek Sayfa (1)', 'link'),
		await textX(page, 'Örnek Sayfa (2)', 'link'),
		await textX(page, 'Örnek Sayfa (3)', 'link'),
		await textX(page, 'Sayfa A', 'link')
	];
	for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeGreaterThan(12);
	expect(await textX(page, 'Sayfa B', 'link')).toBeCloseTo(levels[3], 0);
	// Girintili listelerde sol çizgi (2., 3. ve 4. seviye)
	const lines = await tree(page)
		.locator('ul')
		.evaluateAll((uls) => uls.filter((ul) => getComputedStyle(ul).borderLeftStyle === 'dashed' && parseFloat(getComputedStyle(ul).borderLeftWidth) > 0).length);
	expect(lines).toBe(3);
});

test('iç içe grup açılıp kapanır; kapalı grubun altı görünmez, tercih sayfa değişince korunur', async ({ page }) => {
	await page.goto('/app/developments/tree');
	// Bulunulan sayfa birinci seviyede: derin gruplar varsayılan kapalı (içinde bulunulan sayfa yok)
	await expect(group(page, 'Seviye 2')).toHaveAttribute('aria-expanded', 'false');
	await expect(group(page, 'Seviye 3')).toHaveCount(0);
	await group(page, 'Seviye 2').click();
	await expect(group(page, 'Seviye 3')).toBeVisible();
	await group(page, 'Seviye 3').click();
	await group(page, 'Seviye 4').click();
	await expect(link(page, 'Sayfa B')).toBeVisible();
	await link(page, 'Sayfa B').click();
	await expect(page).toHaveURL(/\/l4\/b$/);
	await expect(link(page, 'Sayfa B')).toHaveAttribute('aria-current', 'page');
	await group(page, 'Seviye 3').click(); // kapat
	await expect(group(page, 'Seviye 4')).toHaveCount(0);
	await link(page, 'Örnek Sayfa (2)').click();
	await expect(page).toHaveURL(/\/l2\/example$/);
	await expect(group(page, 'Seviye 3')).toHaveAttribute('aria-expanded', 'false');
});

test('grup giriş sayfası bölüm dizini: alt sayfalar ve alt grup kart olarak', async ({ page }) => {
	await page.goto('/app/developments/tree/l2/l3');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Seviye 3');
	const main = page.getByRole('main');
	await expect(main.getByRole('link', { name: /Örnek Sayfa \(3\)/ })).toBeVisible();
	await expect(main.getByRole('region', { name: 'Seviye 4' })).toBeVisible();
	await expect(main.getByRole('region', { name: 'Seviye 4' }).getByRole('link', { name: /Sayfa A/ })).toBeVisible();
});

test.describe('dışarıdan seçilen sayfa (kısa ekran: ağaç kaydırılmalı)', () => {
	test.beforeEach(async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 600 });
	});

	test('ağaç kapalıyken aramayla dördüncü seviyedeki sayfaya gidince yol açılır, sayfa görünür alana kayar', async ({ page }) => {
		await page.goto(DEEP);
		// Bütün grupları kapat (içten dışa), sonra bölümün başına git
		for (const name of ['Seviye 4', 'Seviye 3', 'Seviye 2', 'Ağaç Örneği', 'Bileşenler']) await group(page, name).click();
		await expect(group(page, 'Seviye 2')).toHaveCount(0);
		await page.getByRole('navigation', { name: 'Modüller' }).getByRole('link', { name: 'Geliştirme' }).click();
		await expect(page).toHaveURL(/\/app\/developments$/);
		await expect(group(page, 'Ağaç Örneği')).toHaveAttribute('aria-expanded', 'false');

		await page.getByRole('banner').getByRole('button', { name: 'Ara' }).click();
		await page.getByRole('dialog', { name: 'Ara' }).getByRole('combobox').fill('sayfa b');
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(/\/l4\/b$/);
		for (const name of ['Ağaç Örneği', 'Seviye 2', 'Seviye 3', 'Seviye 4']) await expect(group(page, name)).toHaveAttribute('aria-expanded', 'true');
		await expect(link(page, 'Sayfa B')).toHaveAttribute('aria-current', 'page');
		await expect(link(page, 'Sayfa B')).toBeInViewport({ ratio: 1 });
		// Yolda olmayan grup kapalı kalır
		await expect(group(page, 'Bileşenler')).toHaveAttribute('aria-expanded', 'false');
	});

	test('ilk yüklemede derin sayfa görünür alanda; bulunulan sayfanın grubu bilerek kapatılırsa geri açılmaz', async ({ page }) => {
		await page.goto(DEEP);
		await expect(link(page, 'Sayfa A')).toBeInViewport({ ratio: 1 });
		await group(page, 'Seviye 4').click();
		await expect(group(page, 'Seviye 4')).toHaveAttribute('aria-expanded', 'false');
		await page.waitForTimeout(300);
		await expect(group(page, 'Seviye 4')).toHaveAttribute('aria-expanded', 'false');
		await expect(link(page, 'Sayfa A')).toHaveCount(0);
	});

	test('konum çubuğundan üst gruba gidince ağaçta o sayfa görünür alana kayar', async ({ page }) => {
		await page.goto(DEEP);
		await expect(link(page, 'Sayfa A')).toBeInViewport();
		// Ağaç en altta: bölümün girişi (en üstte) görünür alanın dışında
		await tree(page).evaluate((nav) => {
			const scroller = [...nav.querySelectorAll<HTMLElement>('*')].find((el) => getComputedStyle(el).overflowY === 'auto')!;
			scroller.scrollTop = scroller.scrollHeight;
		});
		await expect(tree(page).getByRole('link', { name: 'Giriş', exact: true }).first()).not.toBeInViewport();
		await page.getByRole('navigation', { name: 'Konum' }).getByRole('link', { name: 'Geliştirme' }).click();
		await expect(page).toHaveURL(/\/app\/developments$/);
		const intro = tree(page).locator('[aria-current="page"]');
		await expect(intro).toBeInViewport({ ratio: 1 });
	});
});
