import { test, expect } from '@playwright/test';
import { superuserLogin, createUser, roleOf, remove, loginAs } from './helpers/pb-admin';

// Veri Tablosu demoları: her sayfa açılır, tabloyu çizer, belgedeki bölüme ve koduna bağlanır. "10.000 kayıt ekle" düğmesi
// yalnızca demo.seed izni olanlara görünür (Herkes'e verilmez; developer rolü her şeye izinli). Düğmeye basılmaz:
// testler geliştirme veritabanına 10.000 kayıt eklemesin.
const DEMOS: [path: string, title: string, anchor: string][] = [
	['basic', 'Temel Kullanım', 'hızlı-başlangıç'],
	['columns', 'Kolonlar', 'kolonlar'],
	['flexible-width', 'Esnek Genişlik', 'kolonlar'],
	['sorting', 'Sıralama ve Sayfalama', 'sıralama'],
	['filters', 'Filtreler', 'filtreler-definefilters-filterbar'],
	['selection', 'Seçim', 'satır-seçimi'],
	['keyboard', 'Klavye ve Kopyalama', 'klavye-ve-fare'],
	['cell-edit', 'Hücre Düzenleme', 'hücre-düzenleme'],
	['row-actions', 'Satır Eylemleri', 'satır-silme-createrowdelete'],
	['footer', 'Footer', 'footer'],
	['appearance', 'Görünüm', 'görünüm-ve-kullanıcı-ayarları'],
	['snippets', "Snippet'ler", 'renderın-tam-kontrolü-snippetler'],
	['events', 'Olaylar', 'olaylar'],
	['api', 'Dışarıdan Erişim', 'dışarıdan-erişim-bindthis']
];

for (const [path, title, anchor] of DEMOS) {
	test(`demo: ${path} açılır, tablo çizilir, belge bağlantısı bölüme gider`, async ({ page }) => {
		await page.goto(`/app/data-table/demos/${path}`);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
		await expect(page.getByRole('grid').locator('[data-slc-table-datacell]').first()).toBeVisible();
		const doc = page.getByRole('link', { name: 'Belge' });
		await expect(doc).toHaveAttribute('href', new RegExp(`/blob/main/docs/tr/d01_datatable\\.md#${anchor}$`));
		await expect(doc).toHaveAttribute('target', '_blank');
		const code = page.getByRole('link', { name: 'Kod' });
		await expect(code).toHaveAttribute('href', new RegExp(`/tree/main/src/routes/\\(app\\)/app/data-table/demos/${path}$`));
	});
}

test('demolar girişi tüm demo sayfalarını listeler', async ({ page }) => {
	await page.goto('/app/data-table/demos');
	const main = page.getByRole('main');
	for (const [, title] of DEMOS) await expect(main.getByRole('link', { name: title, exact: true })).toBeVisible();
});

test('olaylar demosu: tıklama ve aktif hücre günlüğe yazılır', async ({ page }) => {
	await page.goto('/app/data-table/demos/events');
	const cell = page.getByRole('grid').locator('[data-slc-table-datacell][data-row="0"][data-col="2"]');
	await cell.click();
	const log = page.locator('ol[aria-live]'); // olay günlüğü
	await expect(log.getByText('onCellClick')).toBeVisible();
	await expect(log.getByText('onActiveCellChange')).toBeVisible();
});

test('olaylar demosu: Temizle günlüğü boşaltır', async ({ page }) => {
	await page.goto('/app/data-table/demos/events');
	await page.getByRole('grid').locator('[data-slc-table-datacell][data-row="0"][data-col="2"]').click();
	const log = page.locator('ol[aria-live]');
	await expect(log.getByText('onCellClick')).toBeVisible();
	await page.getByRole('button', { name: 'Temizle' }).click();
	await expect(log.getByText('onCellClick')).toHaveCount(0);
	await expect(log).toContainText('olaylar burada görünür');
	await expect(page.getByRole('button', { name: 'Temizle' })).toHaveCount(0); // boşken düğme yok
});

test('dışarıdan erişim demosu: Odakla tabloya odaklanır ve aktif hücre yoksa ilk hücreyi seçer', async ({ page }) => {
	await page.goto('/app/data-table/demos/api');
	const grid = page.getByRole('grid');
	await expect(grid.locator('[data-slc-table-datacell]').first()).toBeVisible();
	await page.getByRole('button', { name: 'Odakla' }).click();
	await expect(grid).toBeFocused();
	await expect(grid.locator('[data-slc-table-datacell][data-active]')).toHaveAttribute('data-row', '0');
	await expect(grid.locator('[data-slc-table-datacell][data-active]')).toHaveAttribute('data-col', '0');
	// Yön tuşu hemen çalışır: ilk hücreden sağa
	await page.keyboard.press('ArrowRight');
	await expect(grid.locator('[data-slc-table-datacell][data-active]')).toHaveAttribute('data-col', '1');
});

test('kolonlar sabit px genişlikte (varsayılan), esnek genişlik demosunda minmax', async ({ page }) => {
	const template = async (path: string) => {
		await page.goto(`/app/data-table/demos/${path}`);
		const grid = page.getByRole('grid');
		await expect(grid.locator('[data-slc-table-datacell]').first()).toBeVisible();
		return grid.evaluate((el) => (el as HTMLElement).style.gridTemplateColumns);
	};
	expect(await template('basic')).toBe('160px 160px 120px 170px');
	expect(await template('flexible-width')).toContain('minmax(200px, 2fr)');
});

test('10.000 kayıt düğmesi: demo kullanıcı görmez, developer görür', async ({ page, browser }) => {
	await page.goto('/app/data-table/crud/simple');
	await expect(page.getByRole('grid').locator('[data-slc-table-datacell]').first()).toBeVisible();
	await expect(page.getByRole('button', { name: '10.000 kayıt ekle' })).toHaveCount(0);

	await superuserLogin();
	const email = `e2e-dev-${Date.now()}@example.com`;
	const id = await createUser(email, 'E2E Developer', await roleOf('developer'));
	try {
		const dev = await loginAs(browser, email);
		await dev.goto('/app/data-table/crud/simple');
		await expect(dev.getByRole('button', { name: '10.000 kayıt ekle' })).toBeVisible();
		await dev.goto('/app/data-table/demos/basic');
		await expect(dev.getByRole('button', { name: '10.000 kayıt ekle' })).toBeVisible();
		await dev.context().close();
	} finally {
		await remove('sys_users', id);
	}
});
