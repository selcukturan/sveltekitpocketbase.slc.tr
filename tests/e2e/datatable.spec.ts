import { test, expect, type Page, type Locator } from '@playwright/test';
import { toast } from './helpers/toast';
import { expectTooltip } from './helpers/tooltip';
import { superuserLogin, api, list, remove } from './helpers/pb-admin';
import { setPreference } from './helpers/session';

// Simple CRUD sayfasındaki DataTable: hücre gezinmesi, seçim ve odak.
const URL = '/app/data-table/crud/simple';

const grid = (page: Page) => page.getByRole('grid');
const cell = (page: Page, row: number, col: number) => grid(page).locator(`[data-slc-table-datacell][data-row="${row}"][data-col="${col}"]`);
const activeCell = (page: Page) => grid(page).locator('[data-slc-table-datacell][data-active]');

// Kolonu dolu olan ilk satır. Temiz kurulumda kayıtlar rastgele üretilir (src/lib/app/demo-data.ts) ve isteğe bağlı alanlar
// boş olabilir: değere dayanan testler belirli bir satıra güvenmez.
const filledRow = async (page: Page, col: number) =>
	Number(await grid(page).locator(`[data-slc-table-datacell][data-col="${col}"]`).filter({ hasText: /\d/ }).first().getAttribute('data-row'));

async function openTable(page: Page) {
	await page.goto(URL);
	await expect(cell(page, 0, 2)).toBeVisible();
}

test('hücreye tıklama aktif yapar, oklar ve Home/End gezinir', async ({ page }) => {
	await openTable(page);
	await cell(page, 0, 2).click();
	await expect(grid(page)).toBeFocused();
	await expect(activeCell(page)).toHaveAttribute('data-row', '0');
	await expect(activeCell(page)).toHaveAttribute('data-col', '2');

	await page.keyboard.press('ArrowDown');
	await expect(activeCell(page)).toHaveAttribute('data-row', '1');

	await page.keyboard.press('ArrowRight');
	await expect(activeCell(page)).toHaveAttribute('data-col', '3');

	await page.keyboard.press('Home');
	await expect(activeCell(page)).toHaveAttribute('data-col', '0');

	await page.keyboard.press('End');
	const lastCol = await activeCell(page).getAttribute('data-col');
	expect(Number(lastCol)).toBeGreaterThan(3);

	// aria-activedescendant aktif hücreyi gösterir
	const id = await activeCell(page).getAttribute('id');
	await expect(grid(page)).toHaveAttribute('aria-activedescendant', id!);
});

test('Ctrl+End son satıra gider ve görünür alana kaydırır, Ctrl+Home başa döner', async ({ page }) => {
	await openTable(page);
	await cell(page, 0, 2).click();
	const rowCount = await grid(page).evaluate((el) => Number(el.getAttribute('aria-rowcount')));

	await page.keyboard.press('Control+End');
	const last = activeCell(page);
	await expect(last).toBeInViewport();
	const lastRow = Number(await last.getAttribute('data-row'));
	expect(lastRow).toBeGreaterThan(0);
	expect(lastRow).toBeLessThan(rowCount);

	await page.keyboard.press('Control+Home');
	await expect(activeCell(page)).toHaveAttribute('data-row', '0');
	await expect(activeCell(page)).toHaveAttribute('data-col', '0');
	await expect(activeCell(page)).toBeInViewport();
});

test('hücre tıklaması satırı seçmez; aktif satır renklenir, gezinince taşınır', async ({ page }) => {
	await openTable(page);
	const activeRowCells = grid(page).locator('[data-slc-table-datacell][data-active-row]');
	await cell(page, 1, 3).click();
	await expect(grid(page).locator('[role=row][aria-selected=true]')).toHaveCount(0);
	await expect(activeRowCells.first()).toHaveAttribute('data-row', '1');
	expect(await activeRowCells.evaluateAll((els) => new Set(els.map((el) => el.getAttribute('data-row'))).size)).toBe(1);
	// Rengi seçili satırdan farklı, boş arka plandan farklı
	const bg = (row: number) => cell(page, row, 3).evaluate((el) => getComputedStyle(el).backgroundColor);
	await page.mouse.move(0, 0); // hover rengi karışmasın
	expect(await bg(1)).not.toBe(await bg(2));

	await page.keyboard.press('ArrowDown');
	await expect(activeRowCells.first()).toHaveAttribute('data-row', '2');
	await expect(cell(page, 1, 3)).not.toHaveAttribute('data-active-row');
});

test('Space satırı seçer, Esc seçimi temizler', async ({ page }) => {
	await openTable(page);
	await cell(page, 1, 2).click();
	await page.keyboard.press('Space');
	await expect(grid(page).locator('[role="row"][aria-selected="true"]')).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(grid(page).locator('[role="row"][aria-selected="true"]')).toHaveCount(0);
});

test('drawer kapanınca Tab odağı aktif hücreye döndürür', async ({ page }) => {
	await openTable(page);
	// İşlemler kolonundaki ilk buton: Düzenle
	const actions = cell(page, 0, 1);
	await actions.locator('button').first().click();
	await expect(page).toHaveURL(/cmd=update/);
	await expect(page.getByRole('dialog')).toBeVisible();
	await page.keyboard.press('Escape'); // drawer kapanır, tarayıcı odağı butona geri verir
	await expect(page).not.toHaveURL(/cmd=update/);
	await expect(actions.locator('button').first()).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(grid(page)).toBeFocused();
});

// Test kendi kayıtlarını oluşturur ('seed-e2e-…') ve sonunda siler. Yarıda kalırsa kayıtlar text_optional'da 'seed-e2e-' ile aranıp silinebilir.
async function createRecord(page: Page, text: string) {
	await page.getByRole('button', { name: 'Oluştur' }).first().click();
	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Metin (Gerekli)').fill(text);
	await dialog.getByLabel('Metin (İsteğe Bağlı)').fill(text);
	await dialog.getByRole('button', { name: 'Oluştur' }).click();
	await expect(page).not.toHaveURL(/cmd=create/);
	// URL önce değişir, çekmece kapanma animasyonu (~150 ms) boyunca modal kalır: sayfa inert, fill boşa gider
	await expect(page.locator('dialog[open]')).toHaveCount(0);
}

async function deleteFirstRow(page: Page) {
	await cell(page, 0, 1).locator('button').nth(1).click(); // İşlemler: Düzenle, Sil, Görüntüle
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
}

test('silinen satırla kaybolan odak gride geri verilir (toast sonrasında da)', async ({ page }) => {
	await openTable(page);
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	await createRecord(page, `${stamp}-1`);
	await createRecord(page, `${stamp}-2`);

	const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
	await search.fill(stamp);
	await search.press('Enter');
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(2);
	await expect(cell(page, 0, 3)).toContainText(`${stamp}-1`);

	await cell(page, 0, 3).click(); // aktif hücre: 1. satır, text_optional kolonu
	await deleteFirstRow(page);

	await expect(toast(page, 'Başarıyla silindi!').first()).toBeVisible();
	await expect(grid(page).getByText(`${stamp}-1`, { exact: true })).toHaveCount(0);
	await page.waitForTimeout(800); // toast animasyonu ve gecikmeli DOM değişiklikleri bitsin
	await expect(grid(page)).toBeFocused();
	await expect(activeCell(page)).toHaveAttribute('data-row', '0');

	// temizlik: kalan kayıt
	await deleteFirstRow(page);
	await expect(grid(page).getByText(`${stamp}-2`, { exact: true })).toHaveCount(0);
});

// ---------------------------------------------------------------- 3. aşama: hücre aralığı
const rangeCells = (page: Page) => grid(page).locator('[data-slc-table-datacell][data-in-range]');

test('Shift + oklar aralık seçer, Esc önce aralığı kapatır', async ({ page }) => {
	await openTable(page);
	await cell(page, 0, 2).click();
	await page.keyboard.press('Shift+ArrowDown');
	await page.keyboard.press('Shift+ArrowDown');
	await page.keyboard.press('Shift+ArrowRight');
	await expect(rangeCells(page)).toHaveCount(6); // 3 satır × 2 kolon
	await expect(activeCell(page)).toHaveAttribute('data-row', '2');
	await expect(activeCell(page)).toHaveAttribute('data-col', '3');

	await page.keyboard.press('ArrowDown'); // Shift'siz hareket aralığı kapatır
	await expect(rangeCells(page)).toHaveCount(0);

	await page.keyboard.press('Shift+ArrowUp');
	await expect(rangeCells(page)).toHaveCount(2);
	await page.keyboard.press('Escape');
	await expect(rangeCells(page)).toHaveCount(0);
});

test('Shift + tıklama aktif hücreden tıklanana aralık seçer', async ({ page }) => {
	await openTable(page);
	await cell(page, 1, 2).click();
	await cell(page, 3, 4).click({ modifiers: ['Shift'] });
	await expect(rangeCells(page)).toHaveCount(9); // 3 × 3
});

test('fareyle sürükleme aralık seçer, kenarda otomatik kaydırır', async ({ page }) => {
	await openTable(page);
	const from = await cell(page, 0, 2).boundingBox();
	const to = await cell(page, 2, 3).boundingBox();
	await page.mouse.move(from!.x + 5, from!.y + 5);
	await page.mouse.down();
	await page.mouse.move(to!.x + 5, to!.y + 5, { steps: 5 });
	await page.mouse.up();
	await expect(rangeCells(page)).toHaveCount(6);

	// Alt kenarın dışına sürükleyip beklemek tabloyu aşağı kaydırır
	const box = (await grid(page).boundingBox())!;
	const scrollBefore = await grid(page).evaluate((el) => el.scrollTop);
	await page.mouse.move(from!.x + 5, from!.y + 5);
	await page.mouse.down();
	await page.mouse.move(from!.x + 5, box.y + box.height + 40, { steps: 5 });
	await page.waitForTimeout(600);
	await page.mouse.up();
	expect(await grid(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(scrollBefore);
	expect(Number(await activeCell(page).getAttribute('data-row'))).toBeGreaterThan(2);
});

test('Ctrl+C aralığı sekmeyle ayrılmış metin olarak kopyalar', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openTable(page);
	await cell(page, 0, 2).click();
	await page.keyboard.press('Shift+ArrowDown');
	await page.keyboard.press('Shift+ArrowRight');
	await page.keyboard.press('Control+c');

	const expected = [0, 1].map((r) => [2, 3].map((c) => cell(page, r, c)));
	const rows = await Promise.all(expected.map((cells) => Promise.all(cells.map(async (c) => ((await c.textContent()) ?? '').trim()))));
	// Bildirim tablonun içinde (sağ üst), sayfa toast'ı değil; birkaç saniye sonra kaybolur
	const notice = page.locator('.slc-table-container [role=status]').filter({ hasText: '4 hücre panoya kopyalandı.' });
	await expect(notice).toBeVisible();
	await expect(notice).toContainText('Kopyalandı');
	await expect(notice).toHaveCount(0, { timeout: 5000 });
	const clip = await page.evaluate(() => navigator.clipboard.readText());
	const lines = clip.split('\n').map((line) => line.split('\t'));
	expect(lines).toHaveLength(2);
	expect(lines.map((l) => l.length)).toEqual([2, 2]);
	expect(lines[0][0]).toBe(rows[0][0]); // ID kolonu: ham değer = görünen metin
	expect(lines[1][0]).toBe(rows[1][0]);
});

// ---------------------------------------------------------------- 4. aşama: hücre düzenleme
// Kendi kayıtlarını oluşturur ('seed-e2e-…'), yalnızca onları düzenler ve sonunda siler.
// Görünür kolonlar: 0 seçim, 1 işlemler, 2 id, 3 text_required, 4 text_optional, 5 number, 6 select_single, 7 select_multiple, 8 date, 9 bool
test('hücre düzenleme: yazma/F2/Enter/Esc, sayı, liste, tarih, bool ve doğrulama', async ({ page }) => {
	await openTable(page);
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	await createRecord(page, `${stamp}-1`);
	await createRecord(page, `${stamp}-2`);
	const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
	await search.fill(stamp);
	await search.press('Enter');
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(2);
	const editor = grid(page).locator('.slc-table-editor');

	// Yazmaya başlamak düzenler, Enter kaydedip alt satıra geçer (sıralama text_required: 'aaa…' başta kalır)
	await cell(page, 0, 3).click();
	await page.keyboard.type('aaa yeni');
	await expect(editor).toBeFocused();
	// Editör hücrenin çizgileri dahil kutusunu kaplar: çerçevesi aktif hücre çerçevesiyle örtüşür (alt kenar kalınlaşmaz)
	expect(await editor.boundingBox()).toEqual(await cell(page, 0, 3).boundingBox());
	await page.keyboard.press('Enter');
	await expect(editor).toHaveCount(0);
	await expect(grid(page)).toBeFocused();
	await expect(activeCell(page)).toHaveAttribute('data-row', '1');
	await expect(cell(page, 0, 3)).toHaveText('aaa yeni');

	// Esc iptal eder
	await page.keyboard.press('F2');
	await page.keyboard.type('xyz');
	await page.keyboard.press('Escape');
	await expect(editor).toHaveCount(0);
	await expect(cell(page, 1, 3)).not.toContainText('xyz');

	// Sayı (virgüllü ondalık), Tab sağa geçer. withOverride: yeni değer sunucu yanıtından önce görünür
	// (istek burada geciktirilir), istek sürerken hücre "kaydediliyor" işaretli, bitince işaret kalkar.
	await page.route(/updateCells/, async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 700));
		await route.continue();
	});
	await cell(page, 0, 5).click();
	await page.keyboard.type('12,5');
	await page.keyboard.press('Tab');
	await expect(activeCell(page)).toHaveAttribute('data-col', '6');
	await expect(cell(page, 0, 5)).toHaveAttribute('data-saving', 'true', { timeout: 200 });
	await expect(cell(page, 0, 5)).toHaveText('12,5', { timeout: 200 });
	await expect(cell(page, 0, 5)).not.toHaveAttribute('data-saving');
	await expect(cell(page, 0, 5)).toHaveText('12,5');
	await page.unroute(/updateCells/);

	// Liste: Enter açar, seçenek seçilip Enter kaydeder
	await page.keyboard.press('Enter');
	await grid(page).locator('select.slc-table-editor').selectOption('linux');
	await page.keyboard.press('Enter');
	await expect(cell(page, 0, 6)).toHaveText('linux');

	// Tarih
	await cell(page, 0, 8).dblclick();
	await grid(page).locator('input.slc-table-editor[type="date"]').fill('2026-03-15');
	await page.keyboard.press('Enter');
	await expect(cell(page, 0, 8)).toHaveText('15.03.2026');

	// Bool: Enter düzenleyici açmadan tersine çevirir
	await cell(page, 0, 10).click();
	const before = await cell(page, 0, 10).locator('span').getAttribute('aria-label');
	await page.keyboard.press('Enter');
	await expect(editor).toHaveCount(0);
	await expect(cell(page, 0, 10).locator('span')).not.toHaveAttribute('aria-label', before!);

	// Doğrulama (validateCell): zorunlu alan boşaltılamaz → kaydedilmez, düzenleyici açık kalır ve mesaj görünür
	await cell(page, 0, 3).click();
	await page.keyboard.press('Backspace');
	await page.keyboard.press('Enter');
	await expect(editor).toBeVisible();
	await expect(editor).toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByRole('alert').filter({ hasText: 'Bu alan gereklidir.' })).toBeVisible();
	await page.keyboard.type('b'); // yazınca mesaj kalkar
	await expect(page.getByRole('alert').filter({ hasText: 'Bu alan gereklidir.' })).toHaveCount(0);
	await page.keyboard.press('Enter'); // formdaki en az 3 karakter kuralı; {min} çeviride dolar
	await expect(page.getByRole('alert').filter({ hasText: 'Lütfen en az 3 karakter girin.' })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(editor).toHaveCount(0);
	await expect(cell(page, 0, 3)).toHaveText('aaa yeni');

	// temizlik
	await deleteFirstRow(page);
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(1);
	await deleteFirstRow(page);
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(0);
});

test('Ctrl+V: blok yapıştırır, tek değerle aralığı doldurur, geçersizleri bildirir', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	const clip = (text: string) => page.evaluate((t) => navigator.clipboard.writeText(t), text);
	await openTable(page);
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	await createRecord(page, `${stamp}-1`);
	await createRecord(page, `${stamp}-2`);
	const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
	await search.fill(stamp);
	await search.press('Enter');
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(2);

	// 2×2 blok: sayı + liste (Excel'den kopyalanmış gibi, sondaki satır sonu dahil)
	await cell(page, 0, 5).click();
	await clip('10\tlinux\r\n20,5\twindows\r\n');
	// Kaydın (ve yanıtla gelen liste tazelemesinin) bitmesi beklenir: tazelenince sıralama (-sayı) satırları yer
	// değiştirebilir, imleç kaydı izler. Beklenmezse sonraki tıklama ve Shift+↓ yarışır (aralık tek hücrede kalır).
	const saved = page.waitForResponse((r) => r.url().includes('/updateCells'));
	// Yapıştırılan alan tazelemeye kadar seçilidir (satırlar yer değiştirince aralık kalkar): istek denetim bitene kadar bekletilir
	const checked = Promise.withResolvers<void>();
	await page.route(/\/updateCells/, async (route) => {
		await checked.promise;
		await route.continue();
	});
	await page.keyboard.press('Control+v');
	await expect(rangeCells(page)).toHaveCount(4);
	checked.resolve();
	await saved;
	await page.unroute(/\/updateCells/);
	// Satır sırasına bakılmaz: varsayılan sıralama (-sayı) kayıttan sonra liste tazelenince 20,5'li satırı üste alabilir
	const pairs = async () => [0, 1].map(async (r) => `${await cell(page, r, 5).textContent()}|${await cell(page, r, 6).textContent()}`);
	await expect.poll(async () => (await Promise.all(await pairs())).map((p) => p.trim()).sort()).toEqual(['10|linux', '20,5|windows']);

	// Tek değer + aralık: aralığı doldurur (bool)
	await cell(page, 0, 10).click();
	await page.keyboard.press('Shift+ArrowDown');
	await clip('evet');
	await page.keyboard.press('Control+v');
	await expect(cell(page, 0, 10).locator('span')).toHaveAttribute('aria-label', 'true');
	await expect(cell(page, 1, 10).locator('span')).toHaveAttribute('aria-label', 'true');

	// Tarih-saat: Ctrl+C'nin verdiği PocketBase biçimi (UTC, saat dilimli) geri yapıştırılabilir. Uygulama saat diliminde
	// (Europe/Istanbul, +3) gösterilir. Sayı ve sıralama değişmediği için satırlar yer değiştirmez.
	await cell(page, 0, 9).click();
	await clip('2026-10-27 19:37:00.000Z');
	await page.keyboard.press('Control+v');
	await expect(cell(page, 0, 9)).toHaveText('27.10.2026 22:37');
	await page.keyboard.press('Control+c');
	await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/^2026-10-27[ T]19:37:00(\.000)?Z$/); // tazelemeden önce ISO (T), sonra PocketBase biçimi (boşluk)
	await cell(page, 1, 9).click();
	await page.keyboard.press('Control+v');
	await expect(cell(page, 1, 9)).toHaveText('27.10.2026 22:37');

	// Geçersiz değer kaydedilmez, bildirilir
	// Geçersiz yapıştırma hiçbir değeri değiştirmez (satır sırasından bağımsız kontrol)
	const numbers = async () => (await Promise.all([0, 1].map((r) => cell(page, r, 5).textContent()))).map((v) => v?.trim()).sort();
	await cell(page, 0, 5).click();
	await clip('abc');
	await page.keyboard.press('Control+v');
	await expect(page.getByText('1 hücre yapıştırılamadı').first()).toBeVisible();
	await expect.poll(numbers).toEqual(['10', '20,5']);

	// Düzenlenemeyen hücre (id) sessizce atlanır. Satır sırasına bakılmaz: varsayılan sıralama (-sayı) yukarıdaki
	// yapıştırmalardan sonra liste tazelenince satırların yerini değiştirebilir.
	const ids = await grid(page).locator('[data-slc-table-datacell][data-col="2"]').allTextContents();
	await cell(page, 0, 2).click();
	await clip('xyz');
	await page.keyboard.press('Control+v');
	await expect(grid(page).getByRole('gridcell', { name: 'xyz', exact: true })).toHaveCount(0);
	await expect.poll(async () => (await grid(page).locator('[data-slc-table-datacell][data-col="2"]').allTextContents()).sort()).toEqual(ids.sort());

	// temizlik
	await deleteFirstRow(page);
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(1);
	await deleteFirstRow(page);
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(0);
});

// ---------------------------------------------------------------- olaylar: onLoad, onKeyDown, onContextMenu, aralık özeti, rowClass
test('aralık özeti alt barda: hücre sayısı, toplam, ortalama', async ({ page }) => {
	await openTable(page);
	await cell(page, 0, 5).click(); // number_optional
	await page.keyboard.press('Shift+ArrowDown');
	await page.keyboard.press('Shift+ArrowDown');
	const summary = page.locator('.slc-table-range-info');
	await expect(summary).toContainText('3 hücre');
	await expect(summary).toContainText('Toplam:');
	await expect(summary).toContainText('Ort.:');
	await page.keyboard.press('Escape');
	await expect(summary).toHaveCount(0);
});

test('onLoad: yeni sorgu boş dönerse bilgi verilir', async ({ page }) => {
	await openTable(page);
	const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
	await search.fill(`yok-${Date.now()}`);
	await search.press('Enter');
	await expect(toast(page, 'Gösterilecek veri yok.')).toBeVisible();
});

test('sayfa başına seçici yalnızca kayıt sayısı en küçük seçenekten (30) fazlaysa görünür', async ({ page }) => {
	await openTable(page);
	const perPage = page.getByRole('button', { name: 'Sayfa başına kayıt sayısı' });
	await expect(perPage).toBeVisible(); // demo verisi 30'dan fazla
	const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
	await search.fill(`yok-${Date.now()}`);
	await search.press('Enter');
	await expect(perPage).toHaveCount(0);
	await expect(page.getByText('0–0 / 0')).toBeVisible(); // aralık yazısı kalır
});

test('onKeyDown ile Delete toplu siler, sağ tık menüsü ve rowClass çalışır', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openTable(page);
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	for (const n of [1, 2, 3]) await createRecord(page, `${stamp}-${n}`);
	const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
	await search.fill(stamp);
	await search.press('Enter');
	const rows = grid(page).locator('[role="row"][aria-selected]');
	await expect(rows).toHaveCount(3);

	// rowClass: bool_optional işaretli satır kalın
	await cell(page, 0, 10).click();
	await page.keyboard.press('Enter');
	await expect(cell(page, 0, 3)).toHaveClass(/font-semibold/);
	await expect(cell(page, 1, 3)).not.toHaveClass(/font-semibold/);

	// Sağ tık menüsü → Kopyala
	await cell(page, 0, 3).click({ button: 'right' });
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	await menu.getByRole('menuitem', { name: 'Kopyala' }).click();
	await expect(menu).toHaveCount(0);
	await expect(page.getByText('1 hücre panoya kopyalandı.')).toBeVisible();
	await expect(grid(page)).toBeFocused();

	// İki satırı seç, Delete → onay → ikisi silinir
	await cell(page, 0, 0).click();
	await cell(page, 1, 0).click();
	await cell(page, 0, 3).click();
	await page.keyboard.press('Delete');
	await expect(page.getByText('2 seçili')).toBeVisible();
	// Promise toast: silme sürerken "siliniyor", bitince aynı toast "silindi" (komut isteği yarım saniye bekletilir)
	await page.route('**/_app/remote/**', async (route) => {
		if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 500));
		await route.continue();
	});
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	await expect(toast(page, '2 kayıt siliniyor.')).toBeVisible();
	await expect(toast(page, '2 kayıt silindi.')).toBeVisible();
	await expect(toast(page, '2 kayıt siliniyor.')).toHaveCount(0); // ayrı toast değil, aynısı güncellendi
	await page.unroute('**/_app/remote/**');
	await expect(rows).toHaveCount(1);
	await expect(page.getByText(/\d+ seçili/)).toHaveCount(0); // silinenler seçimden çıkarıldı (table.helpers.deselect)

	// Kalan satır: sağ tık → Sil
	await cell(page, 0, 3).click({ button: 'right' });
	await page.getByRole('menu').getByRole('menuitem', { name: /Sil/ }).click();
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	await expect(rows).toHaveCount(0);
});

test('toplu silme tek transaction: kayıtlardan biri silinemezse hiçbiri silinmez (Batch API)', async ({ page }) => {
	await superuserLogin();
	await openTable(page);
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	try {
		for (const n of [1, 2]) await createRecord(page, `${stamp}-${n}`);
		const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
		await search.fill(stamp);
		await search.press('Enter');
		const rows = grid(page).locator('[role="row"][aria-selected]');
		await expect(rows).toHaveCount(2);

		// İstek sunucuya gitmeden ikinci kayıt başka yerden silinir: batch'te o satır 404 olur
		const [second] = await list('demo_crud', `text_optional = "${stamp}-2"`);
		await page.route(/\/_app\/remote\/[^?]*deleteRecords/, async (route) => {
			await remove('demo_crud', second.id);
			await route.continue();
		});
		await cell(page, 0, 0).click();
		await cell(page, 1, 0).click();
		await cell(page, 0, 3).click();
		await page.keyboard.press('Delete');
		await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();

		// Hata sonrası tablo istemcide tazelenir (dt.createRowDelete): ilk kayıt yerinde (önceden paralel isteklerle silinirdi)
		await expect(toast(page, /Toplu işlem tamamlanamadı/).first()).toBeVisible(); // PocketBase'in İngilizce mesajı değil
		await expect(rows).toHaveCount(1);
		await expect(cell(page, 0, 3)).toHaveText(`${stamp}-1`);
		expect(await list('demo_crud', `text_optional = "${stamp}-1"`)).toHaveLength(1);
	} finally {
		for (const r of await list('demo_crud', `text_optional ~ "${stamp}"`)) await remove('demo_crud', r.id);
	}
});

test('sağ tık menüsü: klavyeyle açılır, oklarla gezinilir, Esc ve kaydırma kapatır, odak tabloya döner', async ({ page }) => {
	await openTable(page);
	const menu = page.getByRole('menu');
	await cell(page, 2, 3).click();

	await page.keyboard.press('Shift+F10');
	await expect(menu).toBeVisible();
	const items = menu.getByRole('menuitem');
	await expect(items.first()).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(items.nth(1)).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp'); // baştan sona döner
	await expect(items.last()).toBeFocused();

	await page.keyboard.press('Escape');
	await expect(menu).toHaveCount(0);
	await expect(grid(page)).toBeFocused();
	await expect(activeCell(page)).toHaveAttribute('data-row', '2');

	// Sağ tık ile açılır, tablo kaydırılınca kapanır
	await cell(page, 1, 3).click({ button: 'right' });
	await expect(menu).toBeVisible();
	await grid(page).evaluate((el) => (el.scrollTop = 200));
	await expect(menu).toHaveCount(0);
});

// ---------------------------------------------------------------- çoklu seçim (Ctrl/⌘)
test('Ctrl + tıklama/sürükleme hücre ekler; özet, kopyalama ve satır seçimi', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openTable(page);
	const summary = page.locator('.slc-table-range-info');

	// Ctrl+tıklama: iki ayrı hücre seçili (önceki aktif hücre de seçime girer); satır seçimi değişmez
	await cell(page, 0, 5).click();
	await cell(page, 2, 5).click({ modifiers: ['Control'] });
	await expect(rangeCells(page)).toHaveCount(2);
	await expect(summary).toContainText('2 hücre');
	await expect(grid(page).locator('[role="row"][aria-selected="true"]')).toHaveCount(0);

	// Seçili hücreye Ctrl+tıklama: çıkarmaz, yalnızca aktif yapar
	await cell(page, 0, 5).click({ modifiers: ['Control'] });
	await expect(rangeCells(page)).toHaveCount(2);
	await expect(activeCell(page)).toHaveAttribute('data-row', '0');

	// Ctrl+sürükleme yeni alan ekler; Shift son alanı genişletir
	const from = await cell(page, 4, 5).boundingBox();
	const to = await cell(page, 5, 5).boundingBox();
	await page.keyboard.down('Control');
	await page.mouse.move(from!.x + 5, from!.y + 5);
	await page.mouse.down();
	await page.mouse.move(to!.x + 5, to!.y + 5, { steps: 4 });
	await page.mouse.up();
	await page.keyboard.up('Control');
	await expect(rangeCells(page)).toHaveCount(4);
	await page.keyboard.press('Shift+ArrowDown');
	await expect(rangeCells(page)).toHaveCount(5);

	// Aynı kolondaki alanlar alt alta kopyalanır (satır sırasıyla)
	await page.keyboard.press('Control+c');
	await expect(page.getByText('5 hücre panoya kopyalandı.')).toBeVisible();
	const lines = (await page.evaluate(() => navigator.clipboard.readText())).split('\n');
	expect(lines).toHaveLength(5);
	expect(lines[0]).toBe(((await cell(page, 0, 5).textContent()) ?? '').trim().replace('.', '').replace(',', '.'));

	// Farklı kolon ve satırlar: yalnızca son alan kopyalanır, uyarı verilir
	await cell(page, 0, 3).click();
	await cell(page, 2, 5).click({ modifiers: ['Control'] });
	await page.keyboard.press('Control+c');
	await expect(page.getByText('yalnızca son alan (1 hücre) kopyalandı', { exact: false })).toBeVisible();

	// Esc hepsini kapatır
	await page.keyboard.press('Escape');
	await expect(rangeCells(page)).toHaveCount(0);
});

// ---------------------------------------------------------------- satır geri dönüşümü
const nextFrames = (page: Page, n = 3) =>
	page.evaluate(
		(n) =>
			new Promise<void>((res) => {
				let i = 0;
				const f = () => (++i >= n ? res() : requestAnimationFrame(f));
				requestAnimationFrame(f);
			}),
		n
	);

async function openPerPage(page: Page, perPage: number) {
	await openTable(page);
	await page.getByRole('button', { name: 'Sayfa başına kayıt sayısı', exact: true }).click(); // "Bu sayfadaki … Excel'e aktar" da /sayfa/ içerir
	await page.getByRole('menuitemradio', { name: String(perPage) }).click();
	await expect.poll(() => grid(page).evaluate((el) => Number(el.getAttribute('aria-rowcount')))).toBeGreaterThan(100);
}

// Görünen hücreler: data-row → [metin|grid satırı] (sütun sırasıyla); satırın aria-rowindex'i grid satırıyla aynı olmalı
const renderedRows = (page: Page) =>
	grid(page).evaluate((el) => {
		const rows: Record<string, string[]> = {};
		for (const c of el.querySelectorAll<HTMLElement>('[data-slc-table-datacell]')) {
			const gridRow = c.style.gridRowStart;
			if (c.closest('[role=row]')!.getAttribute('aria-rowindex') !== gridRow) throw new Error(`aria-rowindex ≠ ${gridRow}`);
			(rows[c.dataset.row!] ??= [])[Number(c.dataset.col)] = `${(c.textContent ?? '').trim()}|${gridRow}`;
		}
		return rows;
	});

test('sanal kaydırma satırları yeniden kullanır: düğüm oluşturmaz, içerik doğru, aktif satır korunur', async ({ page }) => {
	await openPerPage(page, 500);
	await grid(page).evaluate((el) => {
		const w = window as unknown as { __added: number };
		w.__added = 0;
		new MutationObserver((ms) => {
			for (const m of ms) for (const n of m.addedNodes) if (n instanceof Element) w.__added += 1 + n.querySelectorAll('*').length;
		}).observe(el, { childList: true, subtree: true });
	});

	// Aktif hücre: kaydırınca pencereden çıkar (sabitlenir), dönünce aynı DOM düğümü olmalı
	await cell(page, 2, 3).click();
	await cell(page, 2, 3).evaluate((el) => el.setAttribute('data-mark', ''));

	const max = await grid(page).evaluate((el) => el.scrollHeight - el.clientHeight);
	for (let y = 0; y <= max; y += Math.ceil(max / 40)) {
		await grid(page).evaluate((el, y) => (el.scrollTop = y), y);
		await nextFrames(page, 2);
	}
	// Yalnızca aktif satır pencereden çıkarken, aynı yuvaya düşen satır bir kez ('spare') kurulur: en fazla bir satırlık düğüm
	const rowNodes = await grid(page).evaluate((el) => {
		const row = el.querySelector('[data-slc-table-datarow]')!;
		return row.querySelectorAll('*').length + 1;
	});
	expect(await page.evaluate(() => (window as unknown as { __added: number }).__added)).toBeLessThanOrEqual(rowNodes);

	// Kaydırarak gelinen içerik = doğrudan o konumda açılan içerik
	const mid = Math.floor(max / 2);
	await grid(page).evaluate((el, y) => (el.scrollTop = y), mid);
	await nextFrames(page);
	const viaScroll = await renderedRows(page);

	await grid(page).evaluate((el) => (el.scrollTop = 0));
	await nextFrames(page);
	await expect(cell(page, 2, 3)).toHaveAttribute('data-mark', '');
	await expect(grid(page)).toBeFocused();

	await openPerPage(page, 500);
	await grid(page).evaluate((el, y) => (el.scrollTop = y), mid);
	await nextFrames(page);
	const direct = await renderedRows(page);
	expect(Object.keys(direct).length).toBeGreaterThan(10);
	// Kaydırarak gelinen görünümde ayrıca sabitlenen aktif satır (2) vardır; ortak satırlar aynı olmalı
	expect(Object.fromEntries(Object.keys(direct).map((r) => [r, viaScroll[r]]))).toEqual(direct);
});

// ---------------------------------------------------------------- footer kısayolları ve fonksiyon
test('footer: sum(2), avg(2), max(), count() ve fonksiyon yüklü satırlardan hesaplanır', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openTable(page);
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	await createRecord(page, `${stamp}-1`);
	await createRecord(page, `${stamp}-2`);
	const search = page.getByRole('textbox', { name: 'Metin (İsteğe Bağlı)', exact: true });
	await search.fill(stamp);
	await search.press('Enter');
	const rows = grid(page).locator('[role="row"][aria-selected]');
	await expect(rows).toHaveCount(2);

	// Footer hücresi: satır × görünür kolon sırasıyla
	const colCount = Number(await grid(page).getAttribute('aria-colcount'));
	const footer = (row: number, col: number) =>
		grid(page)
			.locator('[data-slc-table-footercell]')
			.nth(row * colCount + col);

	// Sayıları yapıştır: 10 ve 20,5
	await cell(page, 0, 5).click();
	await page.evaluate(() => navigator.clipboard.writeText('10\n20,5'));
	await page.keyboard.press('Control+v');
	await expect(cell(page, 1, 5)).toHaveText('20,5');

	await expect(footer(0, 4)).toHaveText('Toplam'); // çeviri anahtarı (dt_footer_sum)
	await expect(footer(0, 5)).toHaveText('30,50'); // sum(2)
	await expect(footer(1, 5)).toHaveText('15,25'); // avg(2)
	await expect(footer(2, 5)).toHaveText('20,5'); // max(): en fazla 2 basamak, sondaki sıfır yok
	await expect(footer(0, 8)).toHaveText('0'); // count(): boş tarih sayılmaz
	await expect(footer(1, 10)).toHaveText('0 ✓'); // fonksiyon
	await expectTooltip(page, footer(0, 5), 'Bu sayfadaki 2 kayıttan hesaplandı');

	// Veri değişince footer güncellenir (bool işaretle → fonksiyon 1 ✓)
	await cell(page, 0, 10).click();
	await page.keyboard.press('Enter');
	await expect(footer(1, 10)).toHaveText('1 ✓');

	// temizlik
	await deleteFirstRow(page);
	await expect(rows).toHaveCount(1);
	await deleteFirstRow(page);
	await expect(rows).toHaveCount(0);
});

// ---------------------------------------------------------------- görünüm: dar kolonlar
test('dar kolon: ortalı başlık taşmaz, tutamak görünür kalır; footer metni … ile kısalır', async ({ page }) => {
	await openTable(page);
	await page.evaluate(() => localStorage.clear()); // önceki testlerin kayıtlı genişlikleri karışmasın (dil çerezde, kalır)
	await page.reload();
	await expect(cell(page, 0, 10)).toBeVisible();

	// bool_optional (ortalı, sıralanabilir) başlığını en dara sürükle
	const header = grid(page).locator('[role="columnheader"]').nth(10);
	const handle = header.locator('.slc-table-resizer');
	await header.hover();
	const box = (await handle.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await page.mouse.down();
	await page.mouse.move(box.x - 300, box.y + box.height / 2, { steps: 8 });
	await page.mouse.up();

	const headerBox = (await header.boundingBox())!;
	const cellBox = (await cell(page, 0, 10).boundingBox())!;
	expect(Math.round(headerBox.width)).toBe(50); // en küçük genişlik
	expect(Math.abs(headerBox.width - cellBox.width)).toBeLessThan(1); // başlık kolonun dışına taşmıyor
	await header.hover();
	const handleBox = (await handle.boundingBox())!;
	expect(handleBox.x + handleBox.width).toBeLessThanOrEqual(headerBox.x + headerBox.width + 0.5); // tutamak hücrenin içinde
	await expect(handle).toBeInViewport();

	// Footer: 'Ortalama' dar text_optional kolonunda … ile kısalır (kolon varsayılanı 160px: en dara sürüklenir)
	const textHeader = grid(page).locator('[role="columnheader"]').nth(4);
	await textHeader.hover();
	const textHandle = (await textHeader.locator('.slc-table-resizer').boundingBox())!;
	await page.mouse.move(textHandle.x + textHandle.width / 2, textHandle.y + textHandle.height / 2);
	await page.mouse.down();
	await page.mouse.move(textHandle.x - 300, textHandle.y + textHandle.height / 2, { steps: 8 });
	await page.mouse.up();
	const colCount = Number(await grid(page).getAttribute('aria-colcount'));
	const footerText = grid(page)
		.locator('[data-slc-table-footercell]')
		.nth(colCount + 4)
		.locator('.slc-table-footer-text');
	await expect(footerText).toHaveText('Ortalama');
	const truncated = await footerText.evaluate((el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis');
	expect(truncated).toBe(true);

	await page.evaluate(() => localStorage.clear()); // genişlik ayarını geri al
});

test.describe('dar ekran', () => {
	test.use({ viewport: { width: 1100, height: 720 } });
	test('alt bar: aralık özeti seçim bilgisinin arkasında kalmaz, … ile kısalır', async ({ page }) => {
		await openTable(page);
		await grid(page).locator('[role="columnheader"]').nth(0).locator('input').click(); // sayfadaki satırları seç
		await cell(page, 0, 3).click();
		await page.keyboard.press('Shift+End');
		await page.keyboard.press('Shift+PageDown');
		const info = page.locator('.slc-table-range-info');
		await expect(info).toBeVisible();
		await expect(page.locator('.slc-table-selected')).toContainText('seçili');

		const clear = (await page.locator('.slc-table-clear').boundingBox())!;
		const wrap = (await page.locator('.slc-table-range-info-wrap').boundingBox())!;
		expect(wrap.x).toBeGreaterThanOrEqual(clear.x + clear.width); // özet seçim bilgisinden sonra, üstüne binmiyor
		const truncated = await info.evaluate(
			(el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis' && getComputedStyle(el).display === 'block'
		);
		expect(truncated).toBe(true);
		await expectTooltip(page, info, /hücre · Toplam:/); // tam metin ipucunda

		await page.keyboard.press('Escape');
		await page.keyboard.press('Escape');
	});
});

// ---------------------------------------------------------------- çoklu sıralama (Ctrl/⌘ + başlık)
// Düz tıklamayla kolonu tek başına (çoklu sıralama olmadan) istenen yöne getirir: varsayılan sıralamadan bağımsız.
// Düz tıklama yalnızca o kolona göre sıralar; döngü: yok → artan → azalan → yok. Çoklu sıralamada öncelik numaraları görünür.
async function sortOnly(header: Locator, dir: 'ascending' | 'descending', idle: () => Promise<void>) {
	const multi = header.page().getByRole('grid').locator('.slc-table-sort-index');
	for (let i = 0; i < 4 && ((await header.getAttribute('aria-sort')) !== dir || (await multi.count()) > 0); i++) {
		await header.click();
		await idle();
	}
	await expect(header).toHaveAttribute('aria-sort', dir);
	await expect(multi).toHaveCount(0);
}

test('başlıkta Ctrl + tıklama çoklu sıralar; PocketBase iki alana göre sıralar', async ({ page }) => {
	await openTable(page);
	const header = (col: number) => grid(page).locator('[role="columnheader"]').nth(col);
	const idle = () => expect(grid(page).locator('.slc-table-headercell-busy')).toHaveCount(0); // istek sürerken sıralama kilitli
	const sortIndex = (col: number) => header(col).locator('.slc-table-sort-index');

	// Varsayılan sıralama (TABLE.defaultSort, ne olursa olsun) başlıkta görünür: birincil kolonda aria-sort
	await expect(grid(page).locator('[role="columnheader"][aria-sort="ascending"], [role="columnheader"][aria-sort="descending"]')).toHaveCount(1);

	// Düz tıklama yalnızca o kolona göre sıralar (yok → artan → azalan): number_optional azalan olana kadar
	await sortOnly(header(5), 'descending', idle);
	await expect(header(3)).toHaveAttribute('aria-sort', 'none');
	await expect(sortIndex(5)).toHaveCount(0); // tek kolon → öncelik numarası yok

	// Ctrl + tıklama: text_required ikinci sıralama olarak eklenir
	await header(3).click({ modifiers: ['Control'] });
	await idle();
	await expect(sortIndex(5)).toHaveText('1');
	await expect(sortIndex(3)).toHaveText('2');
	await expectTooltip(page, header(3), '2. sıralama, artan');
	await expect(header(3)).not.toHaveAttribute('aria-sort'); // aria-sort yalnızca birincil kolonda
	await expect(header(5)).toHaveAttribute('aria-sort', 'descending');

	// Sunucu birincil alana göre sıraladı: number_optional azalan (boşlar sonda)
	const numbers = await grid(page)
		.locator('[data-slc-table-datacell][data-col="5"]')
		.evaluateAll((cells) =>
			cells
				.map((c) => ({ row: Number((c as HTMLElement).dataset.row), text: (c.textContent ?? '').trim() }))
				.sort((a, b) => a.row - b.row)
				.map((c) => c.text)
		);
	const values = numbers.filter((t) => t !== '—').map((t) => Number(t.replace(/\./g, '').replace(',', '.')));
	expect(values.length).toBeGreaterThan(3);
	expect(values).toEqual([...values].sort((a, b) => b - a));

	// Ctrl + tıklama: ikincil azalana döner, sonra sıralamadan çıkar
	await header(3).click({ modifiers: ['Control'] });
	await idle();
	await expectTooltip(page, header(3), '2. sıralama, azalan');
	await header(3).click({ modifiers: ['Control'] });
	await idle();
	await expect(sortIndex(5)).toHaveCount(0); // tek kolon kaldı
	await expect(header(3)).toHaveAttribute('aria-sort', 'none');

	// Düz tıklama diğerlerini bırakır
	await header(3).click({ modifiers: ['Control'] });
	await idle();
	await header(4).click();
	await idle();
	await expect(header(4)).toHaveAttribute('aria-sort', 'ascending');
	await expect(header(5)).toHaveAttribute('aria-sort', 'none');
	await expect(grid(page).locator('.slc-table-sort-index')).toHaveCount(0);
});

test('footer metni çeviri anahtarıysa seçili dile çevrilir, değilse olduğu gibi', async ({ page }) => {
	await setPreference(page.context(), 'slc_lang', 'en');
	await page.goto('/app/data-table/demos/footer');
	const footers = page.getByRole('grid').locator('[data-slc-table-footercell]');
	await expect(footers.filter({ hasText: 'Total' })).toHaveCount(1);
	await expect(footers.filter({ hasText: 'Average' })).toHaveCount(1);
	await expect(footers.filter({ hasText: 'Toplam' })).toHaveCount(0);
});

test('düzenlemeye girince metin yerinden oynamaz (sayı kolonu: rakamların üst ve alt sınırı, sağ kenar)', async ({ page }) => {
	await openTable(page);
	const target = cell(page, 0, 5);
	await target.click();
	const box = (await target.boundingBox())!;
	// Hücredeki koyu piksellerin sınırları (metin)
	const ink = async () => {
		const png = await page.screenshot({ clip: { x: box.x + 4, y: box.y + 3, width: box.width - 8, height: box.height - 6 } });
		return page.evaluate(async (b64) => {
			const img = new Image();
			img.src = `data:image/png;base64,${b64}`;
			await img.decode();
			const canvas = document.createElement('canvas');
			canvas.width = img.width;
			canvas.height = img.height;
			const ctx = canvas.getContext('2d')!;
			ctx.drawImage(img, 0, 0);
			const d = ctx.getImageData(0, 0, img.width, img.height).data;
			let top = Infinity,
				bottom = -1,
				right = -1;
			for (let y = 0; y < img.height; y++)
				for (let x = 0; x < img.width; x++) {
					const i = (y * img.width + x) * 4;
					if (d[i] + d[i + 1] + d[i + 2] < 300) [top, bottom, right] = [Math.min(top, y), Math.max(bottom, y), Math.max(right, x)];
				}
			return { top, bottom, right };
		}, png.toString('base64'));
	};
	const before = await ink();
	await page.keyboard.press('F2');
	const editor = grid(page).locator('.slc-table-editor');
	await expect(editor).toBeFocused();
	await editor.evaluate((el: HTMLInputElement) => {
		el.style.caretColor = 'transparent'; // imleç piksel sayımına girmesin
		el.setSelectionRange(0, 0);
	});
	// Biçim değişir (4.141,78 → 4141.78) ama rakamlar aynı satırda, sağa yaslı ve aynı yükseklikte kalır.
	// ±1 px: metin değiştiği için kenar yumuşatması yazı tipine göre bir piksel oynayabilir (CI'da sağ kenar 103 → 102);
	// asıl yakalanmak istenen kayma (padding, satır yüksekliği farkı) birkaç pikseldir.
	const after = await ink();
	for (const k of ['top', 'bottom', 'right'] as const) expect(Math.abs(after[k] - before[k]), k).toBeLessThanOrEqual(1);
	await page.keyboard.press('Escape');
});

test('tarih hücresinde yazmaya başlamak ilk karakteri kaybetmez (21 → gün 21; kaydetmeden çıkılır)', async ({ page }) => {
	await openTable(page);
	const editor = grid(page).locator('.slc-table-editor');
	for (const [col, type] of [
		[8, 'date'],
		[9, 'datetime-local']
	] as const) {
		await cell(page, await filledRow(page, col), col).click();
		await page.keyboard.type('21');
		await expect(editor).toBeFocused();
		await expect(editor).toHaveAttribute('type', type);
		// Ay, yıl (ve saat) korunur; yazılan iki karakter de günü oluşturur (ilk karakter kaybolsaydı gün 01 olurdu)
		await expect(editor).toHaveValue(/^\d{4}-\d{2}-21/);
		await page.keyboard.press('Escape');
		await expect(editor).toHaveCount(0);
	}
});

test('geçersiz tarih boş kaydedilmez: eksik/geçersiz tarih alanı hata verir, 31.02 yapıştırılamaz', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await openTable(page);
	const date = cell(page, await filledRow(page, 8), 8);
	const before = await date.textContent();
	const editor = grid(page).locator('.slc-table-editor');

	// Tarayıcının tarih alanı geçersiz/eksik tarihte value'yu '' yapar (badInput); bu "sil" sayılmamalı.
	// Bir bölümü silmek aynı durumu oluşturur (dilden bağımsız; 31.02 gibi).
	await date.click();
	await page.keyboard.press('F2');
	await expect(editor).toBeFocused();
	await page.keyboard.press('Backspace');
	expect(await editor.evaluate((el: HTMLInputElement) => [el.value, el.validity.badInput])).toEqual(['', true]);
	await page.keyboard.press('Enter');
	await expect(editor).toBeFocused(); // açık kalır
	await expect(editor).toHaveAttribute('aria-invalid', 'true');
	await expect(grid(page).getByRole('alert')).toHaveText('Geçersiz değer');
	await page.keyboard.press('Escape');
	await expect(editor).toHaveCount(0);
	await expect(date).toHaveText(before!);

	// Yapıştırma: takvimde olmayan gün ve tanınmayan metin kaydedilmez (sunucuya istek gitmez), bildirilir
	let requests = 0;
	page.on('request', (r) => r.url().includes('/updateCells') && requests++);
	for (const text of ['2026-02-31', '31.02.2026']) {
		await page.evaluate((t) => navigator.clipboard.writeText(t), text);
		await page.keyboard.press('Control+v');
		await expect(page.getByText('1 hücre yapıştırılamadı').first()).toBeVisible();
		await expect(date).toHaveText(before!);
	}
	await page.waitForTimeout(300);
	expect(requests).toBe(0);
});

test('düzenlerken liste tazelenip satırlar yer değiştirirse değer aynı kayda yazılır; kayıt silindiyse düzenleme iptal olur', async ({ page }) => {
	await superuserLogin();
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	const ids: Record<string, string> = {};
	const numbers = async () =>
		Object.fromEntries((await list('demo_crud', `text_required ~ "${stamp}"`)).map((r) => [String(r.text_required).slice(-1), r.number_optional]));

	// Kayıt isteği (ve yanıtındaki tazeleme) release() çağrılana kadar bekletilir: kullanıcı o sırada sonraki hücreyi düzenler
	let release = () => {};
	const hold = () => {
		const gate = new Promise<void>((resolve) => (release = resolve));
		return page.route(/\/updateCells/, async (route) => {
			await gate;
			await route.continue();
		});
	};

	try {
		for (const [name, number_optional] of [
			['A', 30],
			['B', 20],
			['C', 10]
		] as const) {
			const record = await api('collections/demo_crud/records', { method: 'POST', body: JSON.stringify({ text_required: `${stamp}-${name}`, number_optional }) });
			ids[name] = record.id;
		}
		await openTable(page);
		const search = page.getByRole('textbox', { name: 'Metin (Gerekli)', exact: true });
		await search.fill(stamp);
		await search.press('Enter');
		await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(3);
		const order = () => Promise.all([0, 1, 2].map(async (row) => (await cell(page, row, 3).textContent())?.trim().slice(-1)));
		const editor = grid(page).locator('.slc-table-editor');
		await expect.poll(order).toEqual(['A', 'B', 'C']); // varsayılan sıralama: sayı azalan

		// A 30 → 5; yanıt gelmeden B düzenlenir. Tazelemede sıra B, C, A olur: düzenleyici B'yi izler
		await hold();
		await cell(page, 0, 5).click();
		await page.keyboard.type('5');
		await page.keyboard.press('Enter');
		await expect(activeCell(page)).toHaveAttribute('data-row', '1');
		await page.keyboard.type('95');
		await page.keyboard.press('ArrowLeft'); // imleç 9 ile 5 arasında: satır taşınınca yeri korunmalı
		release();
		await expect.poll(order).toEqual(['B', 'C', 'A']);
		await expect(cell(page, 0, 5).locator('.slc-table-editor')).toBeFocused();
		await page.keyboard.type('0');
		await expect(editor).toHaveValue('905');
		await page.unroute(/\/updateCells/);
		await page.keyboard.press('Enter');
		await expect(editor).toHaveCount(0);
		await expect(activeCell(page)).toHaveAttribute('data-row', '1');
		await expect.poll(numbers).toEqual({ A: 5, B: 905, C: 10 });
		await expect(grid(page).locator('[data-saving]')).toHaveCount(0);

		// B kaydedilirken C düzenleniyor ve C silinmiş: düzenleyici kapanır, yazılan değer yerine gelen kayda (A) gitmez
		await hold();
		await cell(page, 0, 5).click();
		await page.keyboard.type('800');
		await page.keyboard.press('Enter');
		await page.keyboard.type('77');
		await expect(cell(page, 1, 5).locator('.slc-table-editor')).toHaveValue('77');
		await remove('demo_crud', ids.C);
		delete ids.C;
		release();
		await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(2);
		await expect(editor).toHaveCount(0);
		await expect(grid(page)).toBeFocused();
		await expect.poll(numbers).toEqual({ A: 5, B: 800 });
	} finally {
		release();
		for (const id of Object.values(ids)) await remove('demo_crud', id);
	}
});

test('son sayfadaki son kayıt silinince önceki sayfaya geçilir', async ({ page }) => {
	await superuserLogin();
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	const rows = grid(page).locator('[role="row"][aria-selected]');
	try {
		// 31 kayıt: 2. sayfada tek kayıt
		for (let i = 0; i < 31; i++)
			await api('collections/demo_crud/records', { method: 'POST', body: JSON.stringify({ text_required: `${stamp}-${i}`, number_optional: 31 - i }) });
		await openTable(page);
		const search = page.getByRole('textbox', { name: 'Metin (Gerekli)', exact: true });
		await search.fill(stamp);
		await search.press('Enter');
		await expect(cell(page, 0, 3)).toHaveText(`${stamp}-0`);
		await page.locator('.slc-table-bar-center').getByRole('button', { name: '2', exact: true }).click();
		await expect(cell(page, 0, 3)).toHaveText(`${stamp}-30`);
		await deleteFirstRow(page);
		await expect(cell(page, 0, 3)).toHaveText(`${stamp}-0`);
		await expect(page.locator('.slc-table-range')).toContainText('30');
		await expect(rows.first()).toBeVisible();
	} finally {
		for (const r of await list('demo_crud', `text_required ~ "${stamp}"`)) await remove('demo_crud', r.id);
	}
});
