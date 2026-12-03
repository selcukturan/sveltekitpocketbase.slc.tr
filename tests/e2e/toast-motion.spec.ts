import { test, expect, type Page } from '@playwright/test';

// Toast animasyonu: yeni toast gelince ya da biri kapanınca diğerleri bulundukları yerden yeni yerlerine tek düz hareketle
// kayar; geri sıçramaz. (Önceden giriş slide + animate:flip aynı kaymayı iki kez uyguluyordu: alttaki toaster'da eski
// toast önce ~70 px aşağı sıçrayıp sonra yukarı çıkıyor, hepsi yeniden çıkıyormuş gibi görünüyordu.)
// Konumlar her karede ölçülür; sahte saat kurulmaz (requestAnimationFrame'i durdurur).
const URL = '/app/developments/components/toast';
const section = (page: Page) => page.getByRole('region', { name: "Sayfa toast'u" });
const toasts = (page: Page) => page.locator('[data-slc-toaster="page-toaster"] [data-slc-toast]');

/** `action` sırasında ve sonrasında 400 ms boyunca işaretli toast'ın üst kenarı (her karede) */
async function trackFirst(page: Page, action: () => Promise<void>) {
	await page.evaluate(() => {
		const w = window as unknown as { __ys: number[] };
		w.__ys = [];
		const el = document.querySelector('[data-e2e-first]')!;
		const start = performance.now();
		const frame = () => {
			w.__ys.push(el.getBoundingClientRect().top);
			if (performance.now() - start < 400) requestAnimationFrame(frame);
		};
		requestAnimationFrame(frame);
	});
	await action();
	await page.waitForTimeout(450);
	return page.evaluate(() => (window as unknown as { __ys: number[] }).__ys);
}

test('alttaki toaster: yeni toast eskileri yalnızca yukarı, kapanan toast yalnızca aşağı kaydırır', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto(URL);
	await section(page).getByRole('button', { name: 'Başarılı', exact: true }).click();
	await expect(toasts(page)).toHaveCount(1);
	await page.waitForTimeout(300); // giriş animasyonu biter
	await toasts(page)
		.first()
		.evaluate((el) => el.setAttribute('data-e2e-first', ''));
	const start = (await toasts(page).first().boundingBox())!.y;

	// İkinci toast altta belirir; ilk toast başladığı yerden yukarı kayar, hiçbir karede aşağı inmez
	const up = await trackFirst(page, () => section(page).getByRole('button', { name: 'Bilgi', exact: true }).click());
	await expect(toasts(page)).toHaveCount(2);
	const top = up.at(-1)!;
	expect(top).toBeLessThan(start - 40);
	for (const [i, y] of up.entries()) {
		expect(y, `kare ${i}`).toBeLessThanOrEqual(start + 1);
		if (i) expect(y, `kare ${i}`).toBeLessThanOrEqual(up[i - 1] + 1);
	}

	// Alttaki (yeni) toast kapanır; ilk toast eski yerine iner, hiçbir karede aşırı gitmez
	const down = await trackFirst(page, () =>
		page.locator('[data-slc-toaster="page-toaster"] [data-slc-toast]:not([data-e2e-first])').getByRole('button', { name: 'Kapat' }).click()
	);
	await expect(toasts(page)).toHaveCount(1);
	expect(Math.abs(down.at(-1)! - start)).toBeLessThanOrEqual(1);
	for (const [i, y] of down.entries()) {
		expect(y, `kare ${i}`).toBeGreaterThanOrEqual(top - 1);
		expect(y, `kare ${i}`).toBeLessThanOrEqual(start + 1);
		if (i) expect(y, `kare ${i}`).toBeGreaterThanOrEqual(down[i - 1] - 1);
	}
});
