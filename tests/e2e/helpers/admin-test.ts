import { test as base } from '@playwright/test';
import { superuserLogin, createUser, remove, roleOf, loginAs } from './pb-admin';

/**
 * `page` demo oturumu yerine geçici bir admin kullanıcısıyla açılır (demo'nun yapamadığı işlemler için, ör. uygulama
 * ayarlarını güncellemek). Kullanıcı worker başına bir kez oluşturulur, sonunda silinir.
 */
export const test = base.extend<object, { adminEmail: string }>({
	adminEmail: [
		// eslint-disable-next-line no-empty-pattern -- Playwright fixture imzası
		async ({}, use) => {
			await superuserLogin();
			const email = `e2e-admin-${Date.now().toString(36)}@slc.tr`;
			const id = await createUser(email, 'E2E Admin', await roleOf('admin'));
			await use(email);
			await remove('sys_users', id);
		},
		{ scope: 'worker' }
	],
	page: async ({ browser, adminEmail }, use) => {
		const page = await loginAs(browser, adminEmail);
		await use(page);
		await page.context().close();
	}
});
export { expect } from '@playwright/test';
