import { test, expect, type Page } from '@playwright/test';
import { superuserLogin, api, remove } from './helpers/pb-admin';
import { readDownload, serialToText, colOf, type XlsxCellRead } from './helpers/xlsx';
import { expectTooltip } from './helpers/tooltip';
import { cleanSheetName } from '../../src/lib/utils/xlsx-write';

// DataTable → Excel'e aktar: dosya gerçekten indirilir, ZIP açılır, sayfadaki hücreler denetlenir (helpers/xlsx.ts).
// Değere dayanan testler kendi kayıtlarını PocketBase'e yazar ('seed-e2e-…') ve sonunda siler.
const URL = '/app/data-table/crud/simple';
const grid = (page: Page) => page.getByRole('grid');
const exportButton = (page: Page) => page.locator('[data-slc-export]');
const textFilter = (page: Page) => page.getByRole('textbox', { name: 'Metin (Gerekli)', exact: true });

// Basit CRUD'un görünür veri kolonları (ekrandaki sırayla); seçim ve işlemler kolonları dosyaya girmez
const SETTINGS = 'Tablo ayarları';
const HEADER = ['ID', 'Metin (Gerekli)', 'Metin (İsteğe Bağlı)', 'Sayı', 'Seçim (Tekli)', 'Seçim (Çoklu)', 'Tarih', 'Tarih-saat', 'Onay', 'Güncellenme'];

async function openTable(page: Page) {
	await page.goto(URL);
	await expect(grid(page).locator('[data-slc-table-datacell]').first()).toBeVisible();
	await expect(exportButton(page)).toBeEnabled();
}

async function exportFile(page: Page, click = () => exportButton(page).click()) {
	const [download] = await Promise.all([page.waitForEvent('download'), click()]);
	return readDownload(download);
}

// Satırın hücreleri kolon harfine göre (boş hücre yazılmaz: harf yoksa boş)
const byColumn = (row: XlsxCellRead[]) => Object.fromEntries(row.map((cell) => [colOf(cell.ref), cell]));

async function search(page: Page, text: string, count: number) {
	await textFilter(page).fill(text);
	await textFilter(page).press('Enter');
	await expect(grid(page).locator('[role="row"][aria-selected]')).toHaveCount(count);
}

const created: string[] = [];
const createRecord = async (data: Record<string, unknown>) => {
	const record = (await api('collections/demo_crud/records', { method: 'POST', body: JSON.stringify(data) })) as { id: string };
	created.push(record.id);
	return record.id;
};

test.beforeAll(superuserLogin);
test.afterAll(async () => {
	for (const id of created.splice(0)) await remove('demo_crud', id);
});

test('düğme varsayılan olarak var; exportable={false} ile yok, helpers.exportXlsx() sayfanın düğmesinden çalışır', async ({ page }) => {
	await openTable(page);
	// Alt çubukta kolonlar ile ayarlar arasında
	const controls = await page.locator('.slc-table-bar-end .slc-dt-control').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
	const at = controls.findIndex((label) => /Excel'e aktar/.test(label ?? ''));
	expect(controls.slice(at - 1, at + 2)).toEqual(['Kolon görünürlüğünü değiştir', controls[at], SETTINGS]);

	await page.goto('/app/data-table/demos/api');
	await expect(grid(page).locator('[data-slc-table-datacell]').first()).toBeVisible();
	await expect(exportButton(page)).toHaveCount(0);
	const file = await exportFile(page, () => page.getByRole('button', { name: "Excel'e aktar", exact: true }).click());
	expect(file.rows.length).toBeGreaterThan(1);
	expect(file.fileName).toMatch(/^disaridan-erisim-\d{4}-\d{2}-\d{2}\.xlsx$/);
});

test('yüklü satırların hepsi (çizilenler değil) ekrandaki sırayla; dosya ve sayfa adı sayfa başlığından', async ({ page }) => {
	await openTable(page);
	await page.getByRole('button', { name: 'Sayfa başına kayıt sayısı', exact: true }).click(); // "Bu sayfadaki … Excel'e aktar" da /sayfa/ içerir
	await page.getByRole('menuitemradio', { name: '500' }).click();
	await expect.poll(() => grid(page).evaluate((el) => Number(el.getAttribute('aria-rowcount')))).toBeGreaterThan(100);
	// Yüklü satır sayısı alt çubuktan ("1–500 / 10.000"); aria-rowcount başlık ve footer satırlarını da sayar
	await expect(page.getByText(/^1–500 \//)).toBeVisible();
	const loaded = 500;
	const rendered = await grid(page).locator('[data-slc-table-datacell][data-col="2"]').count();
	expect(rendered).toBeLessThan(loaded); // sanal kaydırma: hepsi çizilmez

	// Çizilen satırların ID'si (ID kolonu: seçim ve işlemlerden sonra 3.)
	const ids = await grid(page)
		.locator('[data-slc-table-datacell][data-col="2"]')
		.evaluateAll((els) => els.map((el) => [Number((el as HTMLElement).dataset.row), (el.textContent ?? '').trim()] as const));

	const file = await exportFile(page);
	expect(file.fileName).toMatch(/^basit-crud-\d{4}-\d{2}-\d{2}\.xlsx$/);
	expect(file.sheetName).toBe('Basit CRUD');
	await expect(page).toHaveTitle(/^Basit CRUD - /); // sekme de aynı addan (TabTitle)
	expect(file.rows.length - 1).toBe(loaded);
	for (const [row, id] of ids) expect(byColumn(file.rows[row + 1]).A?.value, `satır ${row}`).toBe(id);
	// Başlık: kalın stil, tablodaki metinle aynı; dondurulmuş ve filtreli
	expect(file.rows[0].map((cell) => cell.value)).toEqual(HEADER);
	expect(file.rows[0].every((cell) => cell.type === 'header')).toBe(true);
	expect(file.files['xl/worksheets/sheet1.xml']).toContain('state="frozen"');
	expect(file.files['xl/worksheets/sheet1.xml']).toContain(`<autoFilter ref="A1:J${loaded + 1}"/>`);
});

test('gizlenen kolon, seçim ve işlemler kolonları dosyada yok', async ({ page }) => {
	await openTable(page);
	await page.getByRole('button', { name: 'Kolon görünürlüğünü değiştir' }).click();
	await page.getByRole('checkbox', { name: 'Sayı', exact: true }).uncheck();
	await page.keyboard.press('Escape');
	const file = await exportFile(page);
	expect(file.rows[0].map((cell) => cell.value)).toEqual(HEADER.filter((label) => label !== 'Sayı'));
});

test.describe('tarayıcının saat dilimi uygulamanınkinden farklı (Los Angeles, uygulama İstanbul)', () => {
	test.use({ timezoneId: 'America/Los_Angeles' });

	test('sayı, boolean, liste, tarih, tarih-saat ve boş hücre doğru tipte', async ({ page }) => {
		const stamp = `seed-e2e-${Date.now().toString(36)}`;
		await createRecord({
			text_required: `${stamp}-tip`,
			number_optional: 12.5,
			bool_optional: true,
			date_optional: '2026-01-15 00:00:00.000Z',
			datetime_optional: '2026-01-15 21:30:00.000Z', // İstanbul: 16 Ocak 00:30
			select_optional_multiple: ['html', 'css']
		});
		await openTable(page);
		expect(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)).toBe('America/Los_Angeles');
		await search(page, stamp, 1);
		// Tabloda da aynı gün ve saat (aynı kural)
		await expect(grid(page)).toContainText('15.01.2026');
		await expect(grid(page)).toContainText('16.01.2026 00:30');

		const cells = byColumn((await exportFile(page)).rows[1]);
		expect(cells.B).toMatchObject({ type: 'string', value: `${stamp}-tip` });
		expect(cells.C).toBeUndefined(); // boş metin
		expect(cells.D).toMatchObject({ type: 'number', value: 12.5 });
		expect(cells.E).toBeUndefined(); // boş seçim
		expect(cells.F).toMatchObject({ type: 'string', value: 'html, css' });
		expect(cells.G.type).toBe('date');
		expect(serialToText(cells.G.value as number)).toBe('2026-01-15 00:00');
		expect(cells.H.type).toBe('datetime');
		expect(serialToText(cells.H.value as number)).toBe('2026-01-16 00:30');
		expect(cells.I).toMatchObject({ type: 'bool', value: true });
	});
});

test('metinler metin kalır: formül, baştaki sıfır, Türkçe, XML karakterleri; kontrol karakteri atılır', async ({ page }) => {
	const stamp = `seed-e2e-${Date.now().toString(36)}`;
	const texts = ['=1+1', '007', 'Çığ şöleni İĞÜ ışık', '<&>"\'', 'a\u0001b\u0008c', '+90 555', '-5', '@sum'];
	for (const [i, text] of texts.entries()) await createRecord({ text_required: `${stamp}-${i}`, text_optional: text, number_optional: i });
	await openTable(page);
	await search(page, stamp, texts.length);

	const file = await exportFile(page);
	const written = file.rows.slice(1).map((row) => byColumn(row).C);
	expect(written.every((cell) => cell?.type === 'string')).toBe(true);
	expect(written.map((cell) => cell.value).sort()).toEqual(texts.map((text) => text.replaceAll('\u0001', '').replaceAll('\u0008', '')).sort());
	expect(file.files['xl/worksheets/sheet1.xml']).not.toContain('<f>'); // formül hücresi yok
});

test('seçenek etiketi: { value, label } verilen kolonda hücre ve dosya etiketi gösterir (Kolonlar demosu)', async ({ page }) => {
	await page.goto('/app/data-table/demos/columns');
	await expect(grid(page).locator('[data-slc-table-datacell]').first()).toBeVisible();
	await expect(exportButton(page)).toBeEnabled();
	const OS = ['Linux', 'macOS', 'Windows'];
	const LANGS = ['HTML', 'CSS', 'JavaScript'];
	// Tabloda: tekli seçim kolonu (7.) yalnızca etiket ya da boş
	const shown = await grid(page).locator('[data-slc-table-datacell][data-col="6"]').allTextContents();
	expect(shown.length).toBeGreaterThan(0);
	for (const text of shown) expect([...OS, '—']).toContain(text.trim());

	const { rows } = await exportFile(page);
	const header = rows[0].map((cell) => cell.value);
	const single = colOf(rows[0][header.indexOf('Seçim (Tekli)')].ref);
	const multiple = colOf(rows[0][header.indexOf('Seçim (Çoklu)')].ref);
	const values = (col: string) => rows.slice(1).flatMap((row) => row.filter((cell) => colOf(cell.ref) === col).map((cell) => String(cell.value)));
	expect(values(single).length).toBeGreaterThan(0);
	for (const value of values(single)) expect(OS).toContain(value);
	expect(values(multiple).length).toBeGreaterThan(0);
	for (const value of values(multiple)) for (const item of value.split(', ')) expect(LANGS).toContain(item);
});

test('boş listede düğme devre dışı', async ({ page }) => {
	await openTable(page);
	await search(page, `yok-${Date.now()}`, 0);
	await expect(exportButton(page)).toBeDisabled();
	await expectTooltip(page, exportButton(page), "Excel'e aktar");
});

test('sayfalı listede ipucu yalnızca bu sayfanın aktarılacağını söyler', async ({ page }) => {
	await openTable(page);
	await expect(page.getByText(/^1–30 \//)).toBeVisible(); // toplam kayıt 30'dan fazla
	await expect(exportButton(page)).toHaveAccessibleName("Bu sayfadaki 30 kaydı Excel'e aktar");
	await expectTooltip(page, exportButton(page), "Bu sayfadaki 30 kaydı Excel'e aktar");
	const file = await exportFile(page);
	expect(file.rows.length - 1).toBe(30);
});

test('sayfa adı: yasak karakterler atılır, en fazla 31 karakter, kesmeden sonra da kesme işaretiyle bitmez', () => {
	expect(cleanSheetName("' 'A/B: [1]'")).toBe('AB 1');
	expect(cleanSheetName("''")).toBe('Sheet1');
	expect(cleanSheetName('x'.repeat(40))).toBe('x'.repeat(31));
	expect(cleanSheetName(`${'x'.repeat(30)}'nda`)).toBe('x'.repeat(30));
	expect(cleanSheetName(`${'x'.repeat(29)} 'nda`)).toBe('x'.repeat(29));
	expect(cleanSheetName("Ali'nin Listesi")).toBe("Ali'nin Listesi");
});
