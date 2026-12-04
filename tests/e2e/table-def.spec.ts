import { test, expect, type Page } from '@playwright/test';

// defineTable + columnsFor: tanımdan gelen kolonlar ve izinleri, sayfanın eklediği/ezdiği kolonlar
const grid = (page: Page) => page.getByRole('grid');
const header = (page: Page, text: string) => grid(page).locator('[data-slc-table-headerrow] [role="columnheader"]').filter({ hasText: text });

test('Simple CRUD: tanımdaki sortable kolonlar sıralanır, sayfanın eklediği kolonlar sıralanmaz', async ({ page }) => {
	await page.goto('/app/data-table/crud/simple');
	await expect(grid(page).locator('[data-slc-table-datacell]').first()).toBeVisible();

	// Tanımdan: sıralama ikonu var, tıklayınca sıralanır (varsayılan sıralamadan bağımsız: artan olana kadar tıklanır)
	const number = header(page, 'Sayı');
	await expect(number.locator('.slc-table-sort-icon')).toHaveCount(1);
	for (let i = 0; i < 3 && (await number.getAttribute('aria-sort')) !== 'ascending'; i++) {
		await number.click();
		await expect(grid(page).locator('.slc-table-headercell-busy')).toHaveCount(0);
	}
	await expect(number).toHaveAttribute('aria-sort', 'ascending');

	// prepend ile eklenen işlem kolonu: sıralama ikonu yok, tıklamak sıralamayı değiştirmez
	const actions = header(page, 'İşlemler');
	await expect(actions.locator('.slc-table-sort-icon')).toHaveCount(0);
	await actions.click();
	await expect(number).toHaveAttribute('aria-sort', 'ascending');
	await expect(actions).not.toHaveAttribute('aria-sort');
});

test("Snippet'ler demosu: override ile gizlenen kolon görünmez, Kolonlar menüsünden açılabilir", async ({ page }) => {
	await page.goto('/app/data-table/demos/snippets');
	await expect(grid(page).locator('[data-slc-table-datacell]').first()).toBeVisible();
	await expect(header(page, 'Sayı')).toHaveCount(1);
	await expect(header(page, 'Seçim (Çoklu)')).toHaveCount(0);

	await page.getByRole('button', { name: 'Kolon görünürlüğünü değiştir' }).click();
	const toggle = page.getByRole('checkbox', { name: 'Seçim (Çoklu)' });
	await expect(toggle).not.toBeChecked();
	await toggle.check();
	await expect(header(page, 'Seçim (Çoklu)')).toHaveCount(1);
	await toggle.uncheck(); // ayar persist edilir: eski hâline döndür
});
