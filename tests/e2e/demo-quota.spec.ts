import { test, expect, type Page } from '@playwright/test';
import { toast } from './helpers/toast';
import { superuserLogin, list, remove } from './helpers/pb-admin';

// Demo kullanıcısına günlük sınır (src/lib/app/demo-quota.ts): silme, bildirim gönderme ve form girişi günde 5 kez.
// Sayaç tarayıcıda (localStorage 'slc-demo-quota'); başarılı işlem hak harcar, sınır dolunca işlem yapılmaz.
// Testler demo oturumuyla çalışır (yalnızca demo rolü).
const KEY = 'slc-demo-quota';
const LIMIT = 'Demo kullanıcısı bu işlemi günde en fazla 5 kez yapabilir. Yarın tekrar deneyin.';

const setCounts = (page: Page, counts: Record<string, number>) =>
	page.evaluate(([key, counts]) => localStorage.setItem(key, JSON.stringify({ day: new Date().toLocaleDateString('en-CA'), counts })), [KEY, counts] as const);
const countOf = (page: Page, kind: string) =>
	page.evaluate(([key, kind]) => (JSON.parse(localStorage.getItem(key) ?? '{}') as { counts?: Record<string, number> }).counts?.[kind] ?? 0, [KEY, kind] as const);

test('bildirim: başarılı gönderim hak harcar, 5. gönderimden sonra gönderilmez', async ({ page }) => {
	const title = `e2e-kota-${Date.now()}`;
	await superuserLogin();
	try {
		await page.goto('/app/developments/components/notifications');
		await setCounts(page, { notify: 4 });
		await page.getByLabel('Başlık').fill(title);
		await page.getByLabel('Mesaj').fill('kota');
		await page.getByRole('button', { name: 'Gönder' }).click();
		await expect(toast(page, 'Bildirim gönderildi')).toBeVisible();
		await expect.poll(() => countOf(page, 'notify')).toBe(5);

		await page.getByLabel('Başlık').fill(title);
		await page.getByLabel('Mesaj').fill('kota');
		await page.getByRole('button', { name: 'Gönder' }).click();
		await expect(toast(page, LIMIT)).toBeVisible();
		expect(await list('sys_notification', `title = "${title}"`)).toHaveLength(1);
	} finally {
		for (const item of await list('sys_notification', `title = "${title}"`)) await remove('sys_notification', item.id);
	}
});

test('silme: sınır doluysa onay sorulmaz, bildirilir; ertesi gün sayaç sıfırlanır', async ({ page }) => {
	await page.goto('/app/data-table/crud/simple');
	const grid = page.getByRole('grid');
	await expect(grid.locator('[data-slc-table-datacell][data-row="0"]').first()).toBeVisible();
	await setCounts(page, { delete: 5 });
	await grid.getByRole('button', { name: 'Sil' }).first().click();
	await expect(toast(page, LIMIT)).toBeVisible();
	await expect(page.locator('dialog[open]')).toHaveCount(0);

	// Dünün sayacı geçersiz: hak yeniden açılır (onay sorulur, iptal edilir)
	await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ day: '2000-01-01', counts: { delete: 5 } })), KEY);
	await grid.getByRole('button', { name: 'Sil' }).first().click();
	const dialog = page.locator('dialog[open]');
	await expect(dialog).toBeVisible();
	await dialog.getByRole('button', { name: 'Vazgeç' }).click();
	await expect(dialog).toHaveCount(0);
});
