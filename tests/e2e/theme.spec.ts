import { test, expect } from '@playwright/test';

// Tema: koyu temada tarayıcının kendi bileşenleri (native tarih seçici, <dialog>, popover) de koyu olmalı.
// Önceki hata: :root { color-scheme: light } kuralı .dark'tan sonra yüklendiği için koyu temayı eziyordu; diyalog ve
// popover metni CanvasText (siyah) kalıyor, koyu zeminde görünmüyordu.

test('koyu temada color-scheme dark; diyalog metni açık renk', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('slc:theme', JSON.stringify({ preference: 'dark', current: 'dark' })));
	await page.goto('/app/grapes/crud/simple');
	// Geliştirme sunucusunda CSS sayfadan sonra yüklenir: değer gelene kadar beklenir
	await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('dark');

	await page.getByRole('button', { name: 'Oluştur' }).click();
	const heading = page.getByRole('dialog').getByRole('heading', { name: 'Oluştur' });
	await expect(heading).toBeVisible();
	// Başlık rengi açık olmalı (koyu zeminde okunur): göreli parlaklık > 0.5
	const luminance = await heading.evaluate((el) => {
		const c = document.createElement('canvas').getContext('2d')!;
		c.fillStyle = getComputedStyle(el).color;
		c.fillRect(0, 0, 1, 1);
		const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
		return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
	});
	expect(luminance).toBeGreaterThan(0.5);
});

test('açık temada color-scheme light', async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('slc:theme', JSON.stringify({ preference: 'light', current: 'light' })));
	await page.goto('/app');
	await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe('light');
});

// Tema değişiminde parlama yok: renk, zemin, kenarlık, gölge… için CSS geçişi tanımlı olsaydı tema değişince bu
// özellikler eski renkten yenisine kayar, ekran bir an parlardı. Geçişler yalnızca konum/boyut/saydamlıkta.
const COLOR_PROPS = /color|background|border|shadow|fill|stroke|outline|filter/;
for (const url of ['/app', '/app/data-table/demos/common-features', '/app/developments/components/inputs', '/app/grapes/crud/simple', '/login', '/']) {
	test(`tema değişiminde renk geçişi yok: ${url}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'no-preference' });
		await page.goto(url);
		await expect(page.locator('main').first()).toBeVisible();
		await page.waitForTimeout(500); // geliştirmede CSS sonradan yüklenir (canlı bildirim bağlantısı yüzünden networkidle gelmez)
		const transitions = await page.evaluate(async () => {
			document.documentElement.classList.toggle('dark');
			await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			return document
				.getAnimations()
				.filter((a): a is CSSTransition => a instanceof CSSTransition)
				.map((a) => {
					const target = (a.effect as KeyframeEffect).target as Element;
					return `${a.transitionProperty} @ ${target.tagName.toLowerCase()}.${String(target.className).slice(0, 60)}`;
				});
		});
		expect(transitions.filter((t) => COLOR_PROPS.test(t.split(' @ ')[0]))).toEqual([]);
	});
}
