import { test, expect, type Locator, type Page } from '@playwright/test';
import { toast } from './helpers/toast.ts';
import { PB, PASSWORD, superuserLogin, list, remove, roleOf, createUser, loginAs } from './helpers/pb-admin.ts';

// Ayarlar → Kullanıcılar ve Roller. Geçici bir admin (seviye 300) ve geçici bir developer (600) ile; testin oluşturduğu
// kullanıcıların e-postası ve rollerin adı zz-acc-<stamp> içerir ve test sonunda silinir.
const USERS_URL = '/app/settings/accounts/users';
const ROLES_URL = '/app/settings/accounts/roles';
const stamp = Date.now().toString(36);
const TAG = `zz-acc-${stamp}`;
const REQUIRED = 'Bu alan gereklidir.';
const admin = { email: `${TAG}-admin@test.slc`, id: '' };
const dev = { email: `${TAG}-dev@test.slc`, id: '' };

test.beforeAll(async () => {
	await superuserLogin();
	admin.id = await createUser(admin.email, `${TAG} Admin`, await roleOf('admin'));
	dev.id = await createUser(dev.email, `${TAG} Dev`, await roleOf('developer'));
});

test.afterAll(async () => {
	for (const u of await list('sys_users', `email ~ "${TAG}"`)) await remove('sys_users', u.id);
	for (const r of await list('acl_roles', `label ~ "${TAG}"`)) await remove('acl_roles', r.id);
});

const usersTable = (page: Page) => page.getByRole('grid').first();
const rolesTable = (page: Page) => page.getByTestId('acc-roles');
const rowOf = (table: Locator, text: string) => table.getByRole('row').filter({ has: table.page().getByRole('gridcell', { name: text, exact: true }) });
const drawer = (page: Page) => page.locator('dialog[open]');
async function pick(page: Page, form: Locator, label: string, option: string) {
	await form.getByRole('combobox', { name: label }).click();
	await page.getByRole('option', { name: option, exact: true }).click();
}
// Hata toast'ını görür ve kapatır (üst üste binen toast'lar sonraki satırın düğmelerini örtmesin)
async function expectError(page: Page, text: string) {
	const t = toast(page, text);
	await expect(t).toBeVisible();
	await t.getByRole('button', { name: 'Kapat' }).click();
	await expect(t).toHaveCount(0);
}
// Rol seçici (Relation): seçili olanları değiştirir (label: acl_roles.label)
async function pickRoles(page: Page, form: Locator, labels: string[]) {
	await form.getByLabel('Roller').click();
	const picker = page.locator('dialog[open]').filter({ has: page.getByRole('button', { name: 'Seçimi kaydet' }) });
	const items = picker.getByRole('checkbox');
	await expect.poll(() => items.count(), { timeout: 10000 }).toBeGreaterThan(1);
	for (const item of await items.all()) {
		const checked = (await item.getAttribute('aria-checked')) === 'true';
		if (checked !== labels.includes((await item.textContent())!.trim())) await item.click();
	}
	await picker.getByRole('button', { name: 'Seçimi kaydet' }).click();
}
async function confirmDelete(page: Page, row: Locator) {
	await row.getByRole('button', { name: 'Sil' }).click();
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
}
const signIn = (email: string, password = PASSWORD) =>
	fetch(`${PB}/api/collections/sys_users/auth-with-password`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ identity: email, password })
	});

test('demo kullanıcı: kullanıcılarda yalnızca kendini görür, rolleri görür; hiçbirini değiştiremez', async ({ page }) => {
	await page.goto(USERS_URL);
	await expect(rowOf(usersTable(page), 'demo@slc.tr')).toBeVisible();
	await expect(rowOf(usersTable(page), admin.email)).toHaveCount(0); // PocketBase kuralı: yalnızca kendisi
	await expect(page.getByRole('button', { name: 'Kullanıcı oluştur' })).toHaveCount(0);

	await page.goto(ROLES_URL);
	await expect(rowOf(rolesTable(page), 'Admin 1')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Rol oluştur' })).toHaveCount(0);
	await expect(rolesTable(page).getByRole('button', { name: 'Sil' })).toHaveCount(0);
});

test("rol: tip seviyeyi doldurur, seviye tipin aralığında olmalı, kendi seviyesinden yüksek rol oluşturulamaz; tip ve seviye yalnızca drawer'da düzenlenir", async ({
	browser
}) => {
	const page = await loginAs(browser, admin.email);
	await page.goto(ROLES_URL);
	// Kendinden yüksek rol (developer 600): düzenle ve sil düğmesi yok
	await expect(rowOf(rolesTable(page), 'Developer 1')).toBeVisible();
	await expect(rowOf(rolesTable(page), 'Developer 1').getByRole('button', { name: 'Sil' })).toHaveCount(0);
	await expect(rowOf(rolesTable(page), 'Developer 1').getByRole('button', { name: 'Güncelle' })).toHaveCount(0);

	await page.getByRole('button', { name: 'Rol oluştur' }).click();
	let form = drawer(page);
	await form.getByLabel('Ad', { exact: true }).fill(`${TAG} rol`);
	await expect(form.getByLabel('Seviye', { exact: true })).toHaveValue('100'); // varsayılan tip user
	await expect(form.getByTestId('acc-level-range')).toHaveText('user aralığı: 100–199');
	await pick(page, form, 'Tip', 'developer');
	await expect(form.getByLabel('Seviye', { exact: true })).toHaveValue('600');
	await expect(form.getByTestId('acc-level-range')).toHaveText('developer aralığı: 600+');
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(form.getByText('Kendi seviyenizden yüksek')).toBeVisible();
	expect(await list('acl_roles', `label ~ "${TAG}"`)).toEqual([]);

	// superuser: 200–299; aralık dışı (350) reddedilir, aralık içi (250) kaydedilir
	await pick(page, form, 'Tip', 'superuser');
	await expect(form.getByLabel('Seviye', { exact: true })).toHaveValue('200');
	await form.getByLabel('Seviye', { exact: true }).fill('350');
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(form.getByText('Seviye seçilen tipin aralığında olmalı.')).toBeVisible();
	await form.getByLabel('Seviye', { exact: true }).fill('250');
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(rowOf(rolesTable(page), `${TAG} rol`)).toBeVisible();
	const [role] = await list('acl_roles', `label = "${TAG} rol"`);
	expect(role).toMatchObject({ type: 'superuser', level: 250, status: 'active' });

	// Seviye hücresi düzenlenmez: Enter satırı açar (drawer). Tip ve seviye birlikte değişir.
	const headers = (await rolesTable(page).getByRole('columnheader').allTextContents()).map((h) => h.trim());
	await rowOf(rolesTable(page), `${TAG} rol`).getByRole('gridcell').nth(headers.indexOf('Seviye')).click();
	await page.keyboard.press('Enter');
	await expect(page.locator('.slc-table-editor')).toHaveCount(0);
	form = drawer(page);
	await expect(form.getByLabel('Seviye', { exact: true })).toHaveValue('250'); // rolün kendi seviyesi
	await pick(page, form, 'Tip', 'admin');
	await expect(form.getByLabel('Seviye', { exact: true })).toHaveValue('300');
	await form.getByLabel('Seviye', { exact: true }).fill('450'); // admin: 300–399
	await form.getByRole('button', { name: 'Güncelle' }).click();
	await expect(form.getByText('Seviye seçilen tipin aralığında olmalı.')).toBeVisible();
	await form.getByLabel('Seviye', { exact: true }).fill('300');
	await form.getByRole('button', { name: 'Güncelle' }).click();
	await expect(page).not.toHaveURL(/cmd=/);
	expect((await list('acl_roles', `id = "${role.id}"`))[0]).toMatchObject({ type: 'admin', level: 300 });

	// Kullanımda: silinmez
	const holder = await createUser(`${TAG}-holder@test.slc`, `${TAG} Holder`, role.id);
	await confirmDelete(page, rowOf(rolesTable(page), `${TAG} rol`));
	await expectError(page, 'Kullanıcısı olan rol silinemez');
	await remove('sys_users', holder);

	// Kendi rolü: silinmez
	await confirmDelete(page, rowOf(rolesTable(page), 'Admin 1'));
	await expectError(page, 'Kendi rolünüzü silemez');

	await confirmDelete(page, rowOf(rolesTable(page), `${TAG} rol`));
	await expect(rowOf(rolesTable(page), `${TAG} rol`)).toHaveCount(0);
	expect(await list('acl_roles', `label ~ "${TAG}"`)).toEqual([]);
	await page.context().close();
});

test('kullanıcı: oluşturulur ve giriş yapar; girişi kapatılınca giremez; şifresi değiştirilir; silinir', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	await page.goto(USERS_URL);
	const email = `${TAG}-new@test.slc`;

	await page.getByRole('button', { name: 'Kullanıcı oluştur' }).click();
	let form = drawer(page);
	await form.getByLabel('E-posta', { exact: true }).fill(email);
	// label formda yok: ad ve soyaddan üretilir (PocketBase hook'u; boşluklar kırpılır)
	await expect(form.getByLabel('Ad', { exact: true })).toHaveCount(0);
	await form.getByLabel('Adı', { exact: true }).fill(`  ${TAG} `);
	await form.getByLabel('Soyadı', { exact: true }).fill('   ');
	await form.getByLabel('Şifre', { exact: true }).fill(PASSWORD);
	await form.getByLabel('Şifre (tekrar)', { exact: true }).fill('Baska-1234567');
	// Kendi seviyesinden yüksek rol (developer) seçicide görünür ama verilemez: hata Roller alanının altında
	await pickRoles(page, form, ['Developer 1']);
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(form.getByText('Kendi seviyenizden yüksek')).toBeVisible();
	await pickRoles(page, form, ['User 1']);
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(form.getByText('Şifreler aynı değil.')).toBeVisible();
	await form.getByLabel('Şifre (tekrar)', { exact: true }).fill(PASSWORD);
	await form.getByLabel('Adı', { exact: true }).fill('  ');
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(form.getByText(REQUIRED)).toHaveCount(2); // yalnızca boşluk olan ad ve soyad: iki hata birlikte
	await form.getByLabel('Adı', { exact: true }).fill(`  ${TAG} `);
	await form.getByLabel('Soyadı', { exact: true }).fill('Yeni  Kişi');
	await form.getByLabel('Şifre (tekrar)', { exact: true }).fill(PASSWORD);
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(page).not.toHaveURL(/cmd=/);

	const [created] = await list('sys_users', `email = "${email}"`);
	expect(created).toMatchObject({ name: TAG, surname: 'Yeni  Kişi', label: `${TAG} Yeni Kişi`, verified: true, role: [await roleOf('user')] });
	expect(created.search_label).toBe(`${TAG} Yeni Kişi`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i'));
	expect((await signIn(email)).ok).toBe(true);

	// Hücre düzenlenmez: Enter satırı açar (drawer). Girişi kapat: giremez
	await page.goto(USERS_URL);
	await expect(rowOf(usersTable(page), email)).toBeVisible(); // başlıklar tablo yüklenince okunur
	const headers = (await usersTable(page).getByRole('columnheader').allTextContents()).map((h) => h.trim());
	await rowOf(usersTable(page), email).getByRole('gridcell').nth(headers.indexOf('Giriş')).click();
	await page.keyboard.press('Enter');
	await expect(page.locator('.slc-table-editor')).toHaveCount(0);
	form = drawer(page);
	await form.getByText('Giriş yapabilir (verified)').click();
	await form.getByRole('button', { name: 'Güncelle' }).click();
	await expect(page).not.toHaveURL(/cmd=/);
	expect((await list('sys_users', `id = "${created.id}"`))[0].verified).toBe(false);
	expect((await signIn(email)).ok).toBe(false);

	// Şifre (manageRule: eski şifre gerekmez) ve giriş yeniden açılır
	await rowOf(usersTable(page), email).getByRole('button', { name: 'Güncelle' }).click();
	form = drawer(page);
	await form.getByLabel('Yeni şifre', { exact: true }).fill('Yeni-1234567');
	await form.getByLabel('Şifre (tekrar)', { exact: true }).fill('Yeni-1234567');
	await form.getByText('Giriş yapabilir (verified)').click();
	await form.getByRole('button', { name: 'Güncelle' }).click();
	await expect(page).not.toHaveURL(/cmd=/);
	expect((await signIn(email, 'Yeni-1234567')).ok).toBe(true);

	await confirmDelete(page, rowOf(usersTable(page), email));
	await expect(rowOf(usersTable(page), email)).toHaveCount(0);
	expect(await list('sys_users', `email = "${email}"`)).toEqual([]);
	await page.context().close();
});

test('admin: kendinden yüksek kullanıcıyı düzenleyemez ve silemez; kendini silemez, kendi rollerini değiştiremez', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	await page.goto(USERS_URL);

	// Yüksek seviyeli kullanıcı: e-postası görünmez (PocketBase: emailVisibility kapalıysa yalnızca manageRule'u geçen
	// görür), düzenle ve sil düğmesi yok; adresle açılan drawer form yerine uyarı gösterir
	const devRow = rowOf(usersTable(page), `${TAG} Dev`);
	await expect(devRow).toBeVisible();
	await expect(devRow.getByRole('gridcell', { name: dev.email })).toHaveCount(0);
	await expect(devRow.getByRole('button', { name: 'Güncelle' })).toHaveCount(0);
	await expect(devRow.getByRole('button', { name: 'Sil' })).toHaveCount(0);
	await page.goto(`${USERS_URL}#cmd=update&id=${dev.id}`);
	await expect(drawer(page).getByText('Kendi seviyenizden yüksek')).toBeVisible();
	await expect(drawer(page).getByRole('button', { name: 'Güncelle' })).toHaveCount(0);
	await page.keyboard.press('Escape');

	await confirmDelete(page, rowOf(usersTable(page), admin.email));
	await expectError(page, 'Kendinizi silemezsiniz.');
	expect(await list('sys_users', `id = "${admin.id}"`)).toHaveLength(1);
	await page.context().close();
});

test('PocketBase kuralları (sunucuyu atlayarak): admin yüksek kullanıcının şifresini değiştiremez, yüksek rol veremez, yüksek rol oluşturamaz', async () => {
	const auth = await (await signIn(admin.email)).json();
	const as = (method: string, path: string, body: unknown) =>
		fetch(`${PB}/api/${path}`, { method, headers: { 'Content-Type': 'application/json', Authorization: auth.token }, body: JSON.stringify(body) });
	const developer = await roleOf('developer');
	const holder = await createUser(`${TAG}-pb@test.slc`, `${TAG} PB`, await roleOf('user'));

	expect((await as('PATCH', `collections/sys_users/records/${dev.id}`, { password: 'Ele-1234567', passwordConfirm: 'Ele-1234567' })).ok).toBe(false);
	expect((await as('PATCH', `collections/sys_users/records/${holder}`, { role: [developer] })).ok).toBe(false);
	expect((await as('PATCH', `collections/sys_users/records/${holder}`, { 'role+': [developer] })).ok).toBe(false);
	expect((await as('POST', 'collections/acl_roles/records', { label: `${TAG} pb`, type: 'user', level: 600, status: 'active' })).ok).toBe(false);
	// Kendi seviyesine kadar: geçer (şifre, eski şifre olmadan; manageRule)
	expect((await as('PATCH', `collections/sys_users/records/${holder}`, { password: 'Ele-1234567', passwordConfirm: 'Ele-1234567', verified: false })).ok).toBe(true);
	expect((await signIn(dev.email)).ok).toBe(true); // developer'ın şifresi değişmedi
});
