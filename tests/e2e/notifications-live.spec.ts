import { test, expect } from '@playwright/test';
import { superuserLogin, api, remove, roleOf, createUser, loginAs } from './helpers/pb-admin.ts';
import { toast } from './helpers/toast.ts';

// Canlı bildirim akışı (PocketBase SSE + query.live): yeni bildirim toast'u ve bağlantı koptuğunda zildeki işaret.
// Geçici kullanıcı ve bildirimi test sonunda silinir.
const stamp = Date.now();
const user = { email: `notif-live-${stamp}@test.slc`, id: '' };
const created: string[] = [];

test.beforeAll(async () => {
	await superuserLogin();
	user.id = await createUser(user.email, `Bildirim canlı ${stamp}`, await roleOf('user'));
});

test.afterAll(async () => {
	for (const id of created) await remove('sys_notification', id);
	if (user.id) await remove('sys_users', user.id);
});

const bell = (page: import('@playwright/test').Page) =>
	page
		.getByRole('banner')
		.getByRole('button', { name: /Bildirimler/ })
		.first();

test('yeni bildirim toast\'unda "Aç" detayı açar ve toast\'u kapatır', async ({ browser }) => {
	const page = await loginAs(browser, user.email);
	await expect(bell(page)).toBeVisible();
	// Akış bağlanıp ilk listeyi aldıktan sonra gelen bildirim "yeni" sayılır
	await bell(page).click();
	await expect(page.locator('.popover:popover-open [role="status"][aria-label="Canlı bağlantı aktif"]')).toBeVisible();
	await page.keyboard.press('Escape');

	const title = `e2e canlı ${stamp}`;
	const record = await api('collections/sys_notification/records', {
		method: 'POST',
		body: JSON.stringify({ title, message: 'e2e mesaj', type: 'notification', to: [user.id] })
	});
	created.push(record.id);

	const item = toast(page, title);
	await expect(item).toBeVisible();
	await item.getByRole('button', { name: 'Aç' }).click();
	await expect(item).toHaveCount(0);
	await expect(page.getByRole('dialog').getByRole('heading', { name: title })).toBeVisible();
	await page.context().close();
});

test('bağlantı koparsa zilde işaret görünür, geri gelince kendiliğinden yeniden bağlanır', async ({ browser }) => {
	const page = await loginAs(browser, user.email);
	await expect(bell(page)).toBeVisible();
	const marker = page.locator('[data-notif-offline]');
	await expect(marker).toHaveCount(0);

	await page.context().setOffline(true);
	await expect(marker).toBeVisible({ timeout: 10_000 });
	await expect(bell(page)).toHaveAccessibleName(/Canlı bağlantı yok/);
	await bell(page).click();
	await expect(page.locator('.popover:popover-open')).toContainText('Canlı bağlantı koptu');
	await page.keyboard.press('Escape');

	await page.context().setOffline(false);
	await expect(marker).toHaveCount(0, { timeout: 20_000 });
	await page.context().close();
});
