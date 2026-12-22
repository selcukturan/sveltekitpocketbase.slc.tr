import { test, expect, type Page } from '@playwright/test';
import { toast } from './helpers/toast';

// tooltip attachment: belge düzeyinde tek dinleyici seti (olay delegasyonu) ile mouseenter/leave davranışı
const URL = '/app/data-table/crud/simple';
const grid = (page: Page) => page.getByRole('grid');
const actions = (page: Page, row: number) => grid(page).locator(`[data-slc-table-datacell][data-row="${row}"][data-col="1"] button`);
const tip = (page: Page) => page.locator('.slc-app-tooltip');

test('üzerine gelince görünür, içinde gezinince kalır, çıkınca gizlenir, elemanlar arası geçer', async ({ page }) => {
	await page.goto(URL);
	await expect(grid(page).locator('[data-slc-table-datacell][data-row="0"]').first()).toBeVisible();

	const remove = actions(page, 1).nth(1);
	await remove.hover();
	await expect(tip(page)).toHaveClass(/active/);
	await expect(tip(page)).toHaveText('Sil');

	// İkonun üzerine geçmek elemandan çıkmak değildir
	const box = (await remove.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await expect(tip(page)).toHaveClass(/active/);

	await page.mouse.move(box.x - 200, box.y + 200);
	await expect(tip(page)).not.toHaveClass(/active/);

	await actions(page, 2).nth(2).hover();
	await expect(tip(page)).toHaveText('Görüntüle');
	await expect(tip(page)).toHaveClass(/active/);
});

test('tıklama gizler; fare içeride kaldıkça yeniden açılmaz', async ({ page }) => {
	await page.goto(URL);
	const toggle = page.getByRole('button', { name: 'Temayı Değiştir' });
	await toggle.hover();
	await expect(tip(page)).toHaveText('Temayı Değiştir');
	await expect(tip(page)).toHaveClass(/active/);

	await toggle.click();
	await expect(tip(page)).not.toHaveClass(/active/);
	const box = (await toggle.boundingBox())!;
	await page.mouse.move(box.x + 3, box.y + box.height / 2);
	await page.waitForTimeout(300);
	await expect(tip(page)).not.toHaveClass(/active/);

	await toggle.click(); // temayı geri al
});

// Tooltip'in tetikleyiciye göre konumu: tooltip ve tetikleyicinin dikdörtgenleri
async function rects(page: Page, trigger: ReturnType<Page['locator']>) {
	return { tip: (await tip(page).boundingBox())!, trigger: (await trigger.boundingBox())! };
}

test('klavye: Tab ile odakta açılır, Esc kapatır; fareyle tıklayınca odakta açılmaz; ad farklıysa aria-describedby', async ({ page }) => {
	await page.goto('/app/developments/components/tooltip');
	const target = page.getByRole('region', { name: 'Dene' }).getByRole('button', { name: 'Üzerime gelin' });
	await expect(target).toBeVisible();

	// Klavye: önceki öğeden Tab ile gelinir
	await page.getByRole('region', { name: 'Dene' }).getByRole('button', { name: 'Alt sağ' }).focus();
	await page.keyboard.press('Tab');
	await expect(target).toBeFocused();
	await expect(tip(page)).toHaveClass(/active/);
	await expect(tip(page)).toHaveAttribute('role', 'tooltip');
	await expect(target).toHaveAttribute('aria-describedby', 'slc-tooltip'); // metin ("Bu bir ipucu") addan farklı

	await page.keyboard.press('Escape');
	await expect(tip(page)).not.toHaveClass(/active/);
	await expect(target).not.toHaveAttribute('aria-describedby');

	// Fareyle tıklama odak verir ama :focus-visible değildir: fare çıkınca tooltip açık kalmaz
	await target.click();
	await page.mouse.move(0, 0);
	await expect(tip(page)).not.toHaveClass(/active/);

	// Aynı metinli düğme: aria-describedby eklenmez (ad tekrar okunmasın)
	const theme = page.getByRole('button', { name: 'Temayı Değiştir' });
	await theme.hover();
	await expect(tip(page)).toHaveText('Temayı Değiştir');
	await expect(theme).not.toHaveAttribute('aria-describedby');
});

test("üst katman: modal diyalog içindeki öğenin tooltip'i diyaloğun üstünde görünür", async ({ page }) => {
	await page.goto('/app/developments/components/tooltip');
	await page.getByRole('button', { name: 'Diyaloğu aç' }).click();
	const inner = page.getByRole('dialog').getByRole('button', { name: 'Üzerime gelin' });
	await inner.hover();
	await expect(tip(page)).toHaveText('Diyaloğun üstündeyim');
	// Görünürlük: tooltip alanının ekran görüntüsü, tooltip gizlenince değişmeli (diyaloğun altında kalsaydı aynı olurdu).
	// elementFromPoint kullanılamaz: modal diyalog dışındaki öğeler inert, isabet testine katılmaz.
	const clip = (await tip(page).boundingBox())!;
	const shown = await page.screenshot({ clip });
	await tip(page).evaluate((el) => (el.style.visibility = 'hidden'));
	const hidden = await page.screenshot({ clip });
	await tip(page).evaluate((el) => (el.style.visibility = ''));
	expect(shown.equals(hidden)).toBe(false);
});

test('konum: tetikleyiciye yapışık; yer yoksa karşı tarafa döner; kaydırmada birlikte hareket eder', async ({ page }) => {
	await page.goto('/app/developments/components/tooltip');
	const region = page.getByRole('region', { name: 'Dene' });
	const target = region.getByRole('button', { name: 'Üzerime gelin' });
	await region.getByRole('button', { name: 'Üst', exact: true }).click();
	// Klavye odağında açık kalır (fare imleci kaydırmada düğmeden çıkınca kapanırdı)
	await region.getByRole('button', { name: 'Alt sağ' }).focus();
	await page.keyboard.press('Tab');
	await expect(tip(page)).toHaveClass(/active/);
	let r = await rects(page, target);
	expect(r.tip.y + r.tip.height).toBeLessThanOrEqual(r.trigger.y); // üstte

	// Sayfa kayınca tooltip tetikleyiciyle birlikte gider (JS hesaplaması yok, CSS anchor)
	await target.evaluate((el) => {
		let box = el.parentElement;
		while (box && box.scrollHeight <= box.clientHeight) box = box.parentElement;
		box?.scrollBy(0, 60);
	});
	await expect.poll(async () => (await rects(page, target)).trigger.y).toBeLessThan(r.trigger.y - 30);
	r = await rects(page, target);
	expect(Math.abs(r.tip.y + r.tip.height + 6 - r.trigger.y)).toBeLessThan(3);
	await page.keyboard.press('Escape');

	// Üst çubuktaki düğme: üstte yer yok, "top" istense de alta döner
	const theme = page.getByRole('button', { name: 'Temayı Değiştir' });
	await theme.hover();
	await expect(tip(page)).toHaveText('Temayı Değiştir');
	r = await rects(page, theme);
	expect(r.tip.y).toBeGreaterThanOrEqual(r.trigger.y + r.trigger.height); // altta (varsayılan bottom)
	expect(r.tip.x + r.tip.width).toBeLessThanOrEqual(page.viewportSize()!.width); // sağ kenardan taşmaz
});

test('dokunmatik: dokunuşla açılmaz', async ({ browser }) => {
	const context = await browser.newContext({ hasTouch: true, storageState: 'tests/e2e/.auth/user.json' });
	const page = await context.newPage();
	await page.goto('/app/developments/components/tooltip');
	const target = page.getByRole('region', { name: 'Dene' }).getByRole('button', { name: 'Üzerime gelin' });
	await target.tap();
	await page.waitForTimeout(600);
	await expect(page.locator('.slc-app-tooltip.active')).toHaveCount(0); // öğe hiç oluşmamış olabilir
	await context.close();
});

// Tablo hücresi (tooltipDelegate): hücre başına attachment yok; yalnızca kesilmiş metinde tam metin ipucunda,
// kaydırınca kapanır (sanal satır geri dönüştürülür, ipucu eski metinde kalmaz).
test('tablo hücresi: kesilmiş metinde ipucu, kesilmemişte yok; kaydırınca kapanır', async ({ page }) => {
	await page.goto('/app/data-table/demos/basic');
	const tip = page.locator('#slc-tooltip');
	const grid = page.locator('[role="grid"]');
	await expect(grid.locator('[data-slc-value]').first()).toBeVisible();
	// En geniş kolon: ilk satırda metin uzatılır (kesilir), ikinci satırda kısa kalır
	const col = await grid.locator('[data-slc-table-datacell][data-row="0"]').evaluateAll((cells) => {
		const withValue = cells.filter((c) => c.querySelector('[data-slc-value]'));
		return withValue.sort((a, b) => b.clientWidth - a.clientWidth)[0].getAttribute('data-col');
	});
	const value = (row: number) => grid.locator(`[data-slc-table-datacell][data-row="${row}"][data-col="${col}"] [data-slc-value]`);
	const long = 'Uzun metin '.repeat(30).trim();
	await value(0).evaluate((el, text) => (el.textContent = text), long);
	const short = value(1);
	await short.evaluate((el) => (el.textContent = 'Kısa'));

	await page.mouse.move(0, 0);
	await short.hover();
	await page.waitForTimeout(600); // gecikme (400 ms) geçti, ipucu açılmadı
	await expect(tip).toBeHidden();

	await page.mouse.move(0, 0);
	await value(0).hover();
	await expect(tip).toHaveText(long);
	await expect(tip).toBeVisible();

	await page.mouse.wheel(0, 200);
	await expect(tip).toBeHidden();
});

// Esc ile kapanan popover odağı düğmeye geri verirken tarayıcı başka popover açtırmaz (InvalidStateError): ipucu yine de
// açılır; o sırada DOM değişse de (toast kabı yeniden açılır) ekrandaki toast kaybolmaz.
test('Esc ile kapanan menü: ipucu düğmede açılır, ekrandaki toast kalır, hata yok', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/app');
	const trigger = page.getByRole('banner').getByRole('button', { name: 'Kullanıcı menüsü' });
	const menu = page.getByRole('menu');
	await trigger.click();
	await page.getByRole('menuitem', { name: 'Profilim' }).click();
	const message = toast(page, 'Bu bölüm henüz hazır değil.');
	await expect(message).toBeVisible();

	await trigger.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('menuitem').first()).toBeFocused();
	await page.evaluate(() => document.addEventListener('focusin', () => document.body.append(document.createElement('i')), { once: true }));
	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
	await expect(page.locator('#slc-tooltip')).toBeVisible();
	await expect(message).toBeVisible();
	expect(errors).toEqual([]);
});

test('koşulla kaldırılan ipucu (öğe sayfada kalır) kapanır; seçenek değişince açık kalıp yenilenir', async ({ page }) => {
	await page.goto(URL);
	await expect(actions(page, 1).first()).toBeVisible();
	// Attachment doğrudan çağrılır: {@attach kosul && tooltip(…)} koşul bitince yalnızca temizliği çalıştırır
	const attach = (text: string) =>
		page.evaluate(async (text) => {
			const path = '/src/lib/attachments/tooltip.svelte.ts';
			const { tooltip } = await import(/* @vite-ignore */ path);
			const w = window as unknown as { detach?: () => void };
			let el = document.getElementById('e2e-tip');
			if (!el) {
				el = document.createElement('button');
				el.id = 'e2e-tip';
				el.style.cssText = 'position:fixed;top:200px;left:300px;width:80px;height:40px;z-index:9999';
				document.body.append(el);
			}
			w.detach?.();
			w.detach = tooltip({ text, delay: 0 })(el);
		}, text);
	const detach = () => page.evaluate(() => (window as unknown as { detach: () => void }).detach());

	await attach('Birinci');
	await page.mouse.move(340, 220);
	await expect(tip(page)).toHaveText('Birinci');
	await attach('İkinci');
	await expect(tip(page)).toHaveText('İkinci');
	await expect(tip(page)).toHaveClass(/active/);
	await detach();
	await expect(tip(page)).not.toHaveClass(/active/);
});
