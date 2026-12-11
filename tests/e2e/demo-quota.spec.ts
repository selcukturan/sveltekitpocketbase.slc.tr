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

// Demo hesabıyla bildirim oluşturan tek test (sayım paralel testlerle karışmasın): içerik alanı yok, başlık ve metni
// sunucu üretir (lorem ipsum); hak harcanır, sınır dolunca gönderilmez.
test('bildirim: demo içerik yazamaz, sunucu lorem üretir; başarılı gönderim hak harcar, 5. gönderimden sonra gönderilmez', async ({ page }) => {
	await superuserLogin();
	const since = new Date(Date.now() - 1000).toISOString().replace('T', ' ');
	const [demo] = await list('sys_users', 'email = "demo@slc.tr"');
	const mine = () => list('sys_notification', `from = "${demo.id}" && created >= "${since}"`);
	try {
		await page.goto('/app/developments/components/notifications');
		await setCounts(page, { notify: 4 });
		await expect(page.getByText('lorem ipsum')).toBeVisible(); // açıklama
		await expect(page.getByLabel('Başlık')).toHaveCount(0);
		await expect(page.getByLabel('Mesaj')).toHaveCount(0);
		await page.getByRole('button', { name: 'Gönder' }).click();
		await expect(toast(page, 'Bildirim gönderildi')).toBeVisible();
		await expect.poll(() => countOf(page, 'notify')).toBe(5);
		const [record] = await mine();
		expect(record).toEqual(expect.objectContaining({ type: 'notification', to: [demo.id] }));
		expect(String(record.title)).toMatch(/^[A-Z][a-z]+( [a-z]+){1,4}$/); // 2–5 lorem kelimesi
		expect(String(record.message).length).toBeGreaterThan(10);

		await page.getByRole('button', { name: 'Gönder' }).click();
		await expect(toast(page, LIMIT)).toBeVisible();
		expect(await mine()).toHaveLength(1);
	} finally {
		for (const item of await mine()) await remove('sys_notification', item.id);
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
