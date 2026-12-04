import { test, expect, type Page } from '@playwright/test';

// Klavyeyle gezinme (Tab ve F6): "İçeriğe geç", tablo tek durak (kolon başlıklarına ↑ ile), logo çift durak değil,
// sayfa değişince odak içerikte, F6 ile bölgeler arası. Odak uygulamaya hapsedilmez: son bölgeden sonra F6 ve sayfanın
// sonunda Tab tarayıcıya bırakılır.
const CRUD = '/app/data-table/crud/simple';
const grid = (page: Page) => page.getByRole('grid');

/** Odaklı öğenin kısa tanımı: bölge | ad */
const focused = (page: Page) =>
	page.evaluate(() => {
		const el = document.activeElement as HTMLElement | null;
		if (!el || el === document.body) return 'BODY';
		const region = el.closest('[data-slc-region]')?.getAttribute('data-slc-region') ?? '-';
		const name = el.getAttribute('aria-label') || el.textContent?.trim().replace(/\s+/g, ' ').slice(0, 40) || el.tagName;
		return `${region} | ${el.getAttribute('role') ?? el.tagName.toLowerCase()} | ${name}`;
	});

/** Sayfa hazır olunca odağı sıfırla ve Tab duraklarını topla (sayfanın sonuna ya da sınıra kadar) */
async function tabStops(page: Page, max = 80) {
	await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
	const stops: string[] = [];
	for (let i = 0; i < max; i++) {
		await page.keyboard.press('Tab');
		const stop = await focused(page);
		if (stop === 'BODY') break;
		stops.push(stop);
	}
	return stops;
}

async function openCrud(page: Page) {
	await page.goto(CRUD);
	await expect(grid(page).locator('[data-slc-table-datacell][data-row="0"]').first()).toBeVisible();
}

test('ilk Tab "İçeriğe geç": görünür olur, Enter sonrası Tab içeriğin ilk öğesine gider', async ({ page }) => {
	await openCrud(page);
	await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
	const header = page.locator('[data-slc-region="header"]');
	const headerBefore = (await header.boundingBox())!;
	await page.keyboard.press('Tab');
	const skip = page.getByRole('link', { name: 'İçeriğe geç' });
	await expect(skip).toBeFocused();
	await expect(skip).toBeInViewport();
	// Sabit konumda, içeriğin üstünde: üst çubuk ve içerik yerinden kaymaz
	expect((await header.boundingBox())!.y).toBe(headerBefore.y);
	expect(await skip.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(new RegExp(`${CRUD}$`)); // adres (#) değişmez: drawer'ı tetiklemez
	await page.keyboard.press('Tab');
	expect(await focused(page)).toBe('content | input | Metin (Gerekli)'); // filtrenin ilk alanı
});

test('Tab sırası: logo yok (raydaki Ana Sayfa yeter), kolon başlıkları yok (tablo tek durak), sayfanın sonunda tarayıcıya', async ({ page }) => {
	await openCrud(page);
	const stops = await tabStops(page);
	expect(stops[0]).toContain('İçeriğe geç');
	expect(stops.filter((s) => s.endsWith('| Ana Sayfa'))).toHaveLength(1);
	expect(stops.filter((s) => s.includes('| columnheader |'))).toHaveLength(0);
	expect(stops.filter((s) => s.includes('| grid |'))).toHaveLength(1);
	// Sayfanın sonunda odak belgeden çıkar (BODY): uygulama Tab'i hapsetmez
	expect(stops.length).toBeLessThan(80);
});

test('kolon başlıkları klavyeyle: ilk satırda ↑ başlığa, ← → başlıklar arası, Enter sıralar, ↓ veriye döner', async ({ page }) => {
	await openCrud(page);
	await grid(page).focus(); // klavyeyle gelişte imleç ilk satırın ilk hücresinde
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight'); // ID kolonu
	await page.keyboard.press('ArrowUp');
	const header = (name: string) => grid(page).getByRole('columnheader', { name: new RegExp(`^${name}`) });
	await expect(header('ID')).toBeFocused();
	// İmleç başlıktayken veri hücresinde iz (aktif hücre çerçevesi) kalmaz
	const activeCell = grid(page).locator('[data-slc-table-datacell][data-active]');
	expect(await activeCell.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
	await page.keyboard.press('ArrowRight');
	await expect(header('Metin \\(Gerekli\\)')).toBeFocused();
	await page.keyboard.press('ArrowLeft');
	await expect(header('ID')).toBeFocused();
	const before = await header('ID').getAttribute('aria-sort');
	await page.keyboard.press('Enter');
	await expect(header('ID')).not.toHaveAttribute('aria-sort', before ?? 'none');
	await page.keyboard.press('ArrowDown');
	await expect(grid(page)).toBeFocused();
	await expect(activeCell).toHaveAttribute('data-row', '0');
	expect(await activeCell.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
});

test('sayfa değişince odak içerikte: sonraki Tab menüden değil içerikten başlar', async ({ page }) => {
	await openCrud(page);
	const rail = page.getByRole('navigation', { name: 'Modüller' });
	await rail.getByRole('link', { name: 'Ana Sayfa', exact: true }).focus();
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/app$/);
	await expect(page.locator('[data-slc-region="content"]')).toBeFocused();
	await page.keyboard.press('Tab');
	expect(await focused(page)).toMatch(/^content \|/);
});

test('F6: üst çubuk → ray → menü ağacı → içerik; Shift+F6 geri; son bölgeden sonra tarayıcıya bırakılır', async ({ page }) => {
	await openCrud(page);
	await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
	// F6'nın engellenip engellenmediği (son bölgede tarayıcıya bırakılmalı)
	await page.evaluate(() => window.addEventListener('keydown', (e) => e.key === 'F6' && ((window as unknown as { __f6: boolean }).__f6 = e.defaultPrevented)));
	const f6 = async (shift = false) => {
		await page.keyboard.press(shift ? 'Shift+F6' : 'F6');
		return { at: await focused(page), prevented: await page.evaluate(() => (window as unknown as { __f6: boolean }).__f6) };
	};
	expect((await f6()).at).toBe('header | button | Paneli Gizle');
	expect((await f6()).at).toBe('rail | a | Veri Tablosu'); // bulunulan modül
	expect((await f6()).at).toBe('tree | a | Basit CRUD'); // bulunulan sayfa (gizle/göster düğmesi değil)
	expect((await f6()).at).toBe('content | input | Metin (Gerekli)'); // içeriğin (main) ilk öğesi
	const last = await f6();
	expect(last.prevented).toBe(false); // tarayıcıya bırakıldı (gerçek tarayıcıda adres çubuğu)
	expect(last.at).toMatch(/^content \|/);
	expect((await f6(true)).at).toBe('tree | a | Basit CRUD');

	// Tarayıcı çubuğundan F6 ile dönüş (pencere odağı geri alır): döngü ilk bölgeden sürer, içerikle tarayıcı arasında
	// gidip gelmez. Shift+F6 ile çıkıldıysa son bölgeye döner.
	await page.keyboard.press('F6'); // içerik
	await page.keyboard.press('F6'); // tarayıcıya bırakıldı
	await page.evaluate(() => window.dispatchEvent(new FocusEvent('focus')));
	await expect.poll(() => focused(page)).toBe('header | button | Paneli Gizle');
	await page.keyboard.press('Shift+F6'); // ilk bölgeden geri: tarayıcıya
	await page.evaluate(() => window.dispatchEvent(new FocusEvent('focus')));
	await expect.poll(() => focused(page)).toBe('content | input | Metin (Gerekli)');
	// Fareyle dönüş devri iptal eder: odak tıklanan yerde kalır
	await page.keyboard.press('F6'); // tarayıcıya
	await page.locator('[data-slc-region="content"] input').first().dispatchEvent('pointerdown');
	await page.locator('[data-slc-region="content"] input').first().focus();
	await page.evaluate(() => window.dispatchEvent(new FocusEvent('focus')));
	await page.waitForTimeout(50);
	expect(await focused(page)).toBe('content | input | Metin (Gerekli)');
});

test('F6 modal pencere açıkken çalışmaz: odak pencerede kalır', async ({ page }) => {
	await openCrud(page);
	await page.getByRole('banner').getByRole('button', { name: 'Ara' }).click();
	const palette = page.getByRole('dialog', { name: 'Ara' });
	await expect(palette.getByRole('combobox')).toBeFocused();
	await page.keyboard.press('F6');
	await expect(palette.getByRole('combobox')).toBeFocused();
});

test('tabloda Tab hücreler arasında değil: odak tablodan çıkar (düzenlerken kaydedip yana geçer, bkz. datatable.spec)', async ({ page }) => {
	await openCrud(page);
	await grid(page).focus(); // aktif hücre: ilk satırın ilk hücresi
	await page.keyboard.press('Tab');
	await expect(grid(page)).not.toBeFocused();
	expect(await focused(page)).toMatch(/Sayfalama|^content \| button \| 1$/);
	await page.keyboard.press('Shift+Tab');
	await expect(grid(page)).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(grid(page)).not.toBeFocused();
	expect(await focused(page)).toBe('content | button | Oluştur');
});

test('ray ve menü ağacının ilk öğesinde odak halkası kesilmez (kaydırma kabının tepesinde pay var)', async ({ page }) => {
	await openCrud(page);
	for (const region of ['rail', 'tree']) {
		const gap = await page.locator(`[data-slc-region="${region}"] nav`).evaluate((nav) => {
			const scroller = [...nav.querySelectorAll<HTMLElement>('*')].find((el) => getComputedStyle(el).overflowY === 'auto') ?? nav;
			const first = scroller.querySelector('a[href]:not([tabindex="-1"]), button')!;
			return first.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
		});
		expect(gap, region).toBeGreaterThanOrEqual(4); // halka: 2 px kalınlık + 2 px boşluk
	}
});

test('tabloya Tab ile gelince ilk hücre aktif: görünür odak hücrenin çerçevesi, tablonun kendi çerçevesi yok', async ({ page }) => {
	await openCrud(page);
	await page.getByRole('button', { name: 'Oluştur', exact: true }).focus();
	await page.keyboard.press('Tab');
	await expect(grid(page)).toBeFocused();
	const active = grid(page).locator('[data-slc-table-datacell][data-active]');
	await expect(active).toHaveCount(1);
	await expect(active).toHaveAttribute('data-row', '0');
	await expect(active).toHaveAttribute('data-col', '0');
	await expect(grid(page)).toHaveAttribute('aria-activedescendant', /.+/);
	expect(await grid(page).evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
});
