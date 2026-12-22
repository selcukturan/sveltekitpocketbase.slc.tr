import { test, expect, type Locator, type Page } from '@playwright/test';
import { superuserLogin, api, list, remove, roleOf, createUser, loginAs } from './helpers/pb-admin.ts';

// Kaynak (menü) ve işlem düzenleme ekranı (Ayarlar → Sistem → Kaynaklar). Geçici bir yönetici (Admin rolü) ile yazılır;
// testin oluşturduğu kaynak ve işlemlerin anahtarı zz_e2e_ ile başlar ve test sonunda silinir.
// Satırlar sanal kaydırmayla çizilir: ekrana sığmayan satır DOM'da yoktur. Kaynak eklenince de (ör. bu depoyu temel alan
// uygulamaların modülleri) aranan satırlar çizilsin diye pencere yüksek tutulur; loginAs ile açılan sayfalara da uygulanır.
// Listenin sonlarındaki satır için bu yetmez: showRow tabloyu satıra kadar kaydırır.
test.use({ viewport: { width: 1280, height: 2600 } });

const URL = '/app/settings/acl/resources';
const ACTIONS_URL = '/app/settings/acl/actions';
const stamp = Date.now().toString(36);
const KEY = `zz_e2e_${stamp}`; // özellik (kök) kaynağı
const ACTION = `zz_e2e_${stamp}`;
const admin = { email: `acl-res-${stamp}@test.slc`, id: '' };

test.beforeAll(async () => {
	await superuserLogin();
	admin.id = await createUser(admin.email, `Kaynak Yöneticisi ${stamp}`, await roleOf('admin'));
});

test.afterAll(async () => {
	for (const r of await list('acl_resources', `key ~ "zz_e2e_${stamp}"`)) await remove('acl_resources', r.id);
	for (const a of await list('acl_actions', `key ~ "zz_e2e_${stamp}"`)) await remove('acl_actions', a.id);
	if (admin.id) await remove('sys_users', admin.id);
});

const resources = (page: Page) => page.getByTestId('acl-resources');
const actionsTable = (page: Page) => page.getByTestId('acl-actions');
const rowOf = (table: Locator, text: string) => table.getByRole('row').filter({ has: table.page().getByRole('gridcell', { name: text, exact: true }) });
/** Satırı çizilene kadar tabloyu kaydırır: liste pencereden uzunsa satır DOM'da olmayabilir (sanal kaydırma) */
async function showRow(table: Locator, text: string) {
	const row = rowOf(table, text);
	const grid = table.getByRole('grid');
	await expect(grid.getByRole('gridcell').first()).toBeVisible();
	await expect(async () => {
		if ((await row.count()) === 0)
			await grid.evaluate((el) => {
				const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
				el.scrollTop = atEnd ? 0 : el.scrollTop + el.clientHeight / 2;
			});
		await expect(row).toBeVisible({ timeout: 100 });
	}).toPass({ intervals: [50], timeout: 15_000 });
	return row;
}
const drawer = (page: Page) => page.locator('dialog[open]');
async function pick(page: Page, form: Locator, label: string, option: string) {
	await form.getByRole('combobox', { name: label }).click();
	await page.getByRole('option', { name: option, exact: true }).click();
}

test('demo kullanıcı kaynakları ve işlemleri görür, değiştiremez', async ({ page }) => {
	await page.goto(URL);
	await expect(rowOf(resources(page), 'data_table.crud.simple')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Kaynak oluştur' })).toHaveCount(0);
	await expect(resources(page).getByRole('button', { name: 'Güncelle' })).toHaveCount(0);
	await rowOf(resources(page), 'data_table.crud.simple').getByRole('gridcell').nth(1).click(); // Ad
	await page.keyboard.press('Enter');
	await expect(page.locator('.slc-table-editor')).toHaveCount(0);

	await page.goto(ACTIONS_URL);
	await expect(rowOf(actionsTable(page), 'access')).toBeVisible();
	await expect(page.getByRole('button', { name: 'İşlem oluştur' })).toHaveCount(0);
	await expect(actionsTable(page).getByRole('button', { name: 'Sil' })).toHaveCount(0);
});

test('kaynak oluşturma: kurallar alanın altında (sayfa adresi yoksa), geçerli özellik kaydedilir; hücrede ad ve sıra düzenlenir; silinir', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	await page.goto(URL);

	// Olmayan bir adrese sayfa: sunucu reddeder, hata Adres alanında
	await page.getByRole('button', { name: 'Kaynak oluştur' }).click();
	let form = drawer(page);
	await form.getByLabel('Anahtar', { exact: true }).fill(`${KEY}.yok`);
	await form.getByLabel('Ad', { exact: true }).fill('E2E sayfa');
	await pick(page, form, 'Üst kaynak', 'Veri Tablosu');
	await form.getByLabel('Adres', { exact: true }).fill('/app/boyle-bir-sayfa-yok');
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(form.getByText('Bu adreste bir sayfa yok')).toBeVisible();
	expect(await list('acl_resources', `key ~ "${KEY}"`)).toEqual([]);

	// Var olan bir sayfa (/ içeren adres metin şemasından geçer, sunucu sayfayı bulur) kabul edilir. Kaynak pasif ve en
	// sonda: aynı adresteki gerçek kaynağın yerine geçmez (paralel testler etkilenmez)
	await form.getByLabel('Adres', { exact: true }).fill('/app/developments/components/toggler');
	await form.getByLabel('Sıra', { exact: true }).fill('9999');
	await form.getByLabel('Aktif', { exact: true }).uncheck();
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(page).not.toHaveURL(/cmd=/);
	expect(await list('acl_resources', `key = "${KEY}.yok"`)).toEqual([
		expect.objectContaining({ kind: 'page', href: '/app/developments/components/toggler', active: false })
	]);

	// Geçerli: özellik (kökte, adressiz; erişim işlemi varsayılan seçili)
	await page.getByRole('button', { name: 'Kaynak oluştur' }).click();
	form = drawer(page);
	await form.getByLabel('Anahtar', { exact: true }).fill(KEY);
	await pick(page, form, 'Tür', 'Özellik');
	await form.getByLabel('Ad', { exact: true }).fill('E2E özellik');
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(rowOf(resources(page), KEY)).toBeVisible();
	const [created] = await list('acl_resources', `key = "${KEY}"`);
	expect(created).toMatchObject({ kind: 'feature', label: 'E2E özellik', active: true });

	// Hücrede ad: Enter, yaz, Enter
	await rowOf(resources(page), KEY).getByRole('gridcell').nth(1).click();
	await page.keyboard.press('Enter');
	await page.keyboard.press('Control+a');
	await page.keyboard.type('E2E özellik 2');
	const saved = page.waitForResponse((r) => r.request().method() === 'POST' && /updateResourceCells/.test(r.url()));
	await page.keyboard.press('Enter');
	// Yanıt tabloyu (getResources) ve kullanıcının menüsünü (getMyAccess) yeni adla taşır; eski ad kalırsa menü eski kalmıştır
	const body = await (await saved).text();
	expect(body).toContain('getMyAccess');
	expect(body).toContain('E2E özellik 2');
	expect(body).not.toMatch(/E2E özellik(?! 2)/);
	await expect.poll(async () => (await list('acl_resources', `key = "${KEY}"`))[0].label).toBe('E2E özellik 2');

	// Sil (onaylı)
	await rowOf(resources(page), KEY).getByRole('button', { name: 'Sil' }).click();
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	await expect(rowOf(resources(page), KEY)).toHaveCount(0);
	expect(await list('acl_resources', `key = "${KEY}"`)).toEqual([]);
	await page.context().close();
});

test('kaynaktan çıkarılan işlemin izinleri de silinir, geri eklenince canlanmaz; uzun adlı rolün izni kaydedilir', async () => {
	const [access] = await list('acl_actions', 'key = "access"');
	const [view] = await list('acl_actions', 'key = "view"');
	const post = (collection: string, data: object) => api(`collections/${collection}/records`, { method: 'POST', body: JSON.stringify(data) });
	const role = await post('acl_roles', { type: 'user', level: 101, status: 'active', label: `E2E ${stamp} `.padEnd(250, 'x') });
	try {
		const resource = await post('acl_resources', { key: `${KEY}.izin`, label: 'E2E izin', kind: 'feature', sort: 9999, active: true, actions: [access.id, view.id] });
		for (const action of [access.id, view.id]) {
			const row = await post('acl_permissions', { resource: resource.id, action, role: role.id, effect: 'allow' });
			expect(row.label).toHaveLength(200); // alan sınırı: uzun etiket kırpılır
		}
		const setActions = (actions: string[]) => api(`collections/acl_resources/records/${resource.id}`, { method: 'PATCH', body: JSON.stringify({ actions }) });
		const granted = async () => (await list('acl_permissions', `resource = "${resource.id}"`)).map((p) => p.action);
		await setActions([access.id]);
		expect(await granted()).toEqual([access.id]);
		await setActions([access.id, view.id]);
		expect(await granted()).toEqual([access.id]);
	} finally {
		await remove('acl_roles', role.id);
	}
});

test('alt kaynağı olan silinemez; hücrede kural ihlali (gruba adres) reddedilir', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	await page.goto(URL);
	await rowOf(resources(page), 'data_table').getByRole('button', { name: 'Sil' }).click();
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	await expect(page.getByText('Alt kaynağı olan kaynak silinemez').last()).toBeVisible();
	expect(await list('acl_resources', 'key = "data_table"')).toHaveLength(1);

	// Grubun adres hücresi düzenlenemez (istemci); eşleşme de (adresi yok)
	const group = rowOf(resources(page), 'data_table.crud');
	const headers = (await resources(page).getByRole('columnheader').allTextContents()).map((h) => h.trim());
	await group.getByRole('gridcell').nth(headers.indexOf('Adres')).click();
	await page.keyboard.press('Enter');
	await expect(page.locator('.slc-table-editor')).toHaveCount(0);
	await page.context().close();
});

test('işlem: oluşturulur, hücrede ad düzenlenir; erişim ve kullanılan işlem silinemez; kullanılmayan silinir', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	await page.goto(ACTIONS_URL);
	await page.getByRole('button', { name: 'İşlem oluştur' }).click();
	const form = drawer(page);
	await form.getByLabel('Anahtar', { exact: true }).fill(ACTION);
	await form.getByLabel('Ad', { exact: true }).fill('E2E işlem');
	await form.getByLabel('Sıra', { exact: true }).fill('9999'); // en sonda: paralel çalışan yetki testlerinin kolon sırası kaymasın
	await form.getByRole('button', { name: 'Oluştur' }).click();
	await expect(rowOf(actionsTable(page), ACTION)).toBeVisible();

	await rowOf(actionsTable(page), 'access').getByRole('button', { name: 'Sil' }).click();
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	await expect(page.getByText('Erişim işlemi silinemez').last()).toBeVisible();

	await rowOf(actionsTable(page), 'list').getByRole('button', { name: 'Sil' }).click();
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	await expect(page.getByText('Bir kaynakta kullanılan işlem silinemez').last()).toBeVisible();

	await rowOf(actionsTable(page), ACTION).getByRole('button', { name: 'Sil' }).click();
	await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	await expect(rowOf(actionsTable(page), ACTION)).toHaveCount(0);
	expect(await list('acl_actions', `key = "${ACTION}"`)).toEqual([]);
	await page.context().close();
});

test('Kaynaklar sayfasının kendi kaydı: silinemez, pasif yapılamaz, adresi ve temel işlemleri değişmez', async ({ browser }) => {
	const PROTECTED = 'settings.acl.resources';
	const [before] = await list('acl_resources', `key = "${PROTECTED}"`);
	const page = await loginAs(browser, admin.email);
	await page.goto(URL);
	const row = await showRow(resources(page), PROTECTED); // başlıklar tablo çizilince okunur
	const message = page.getByText('Kaynaklar sayfasının kendi kaydı silinemez');
	const headers = (await resources(page).getByRole('columnheader').allTextContents()).map((h) => h.trim());
	const rejected = async (act: () => Promise<void>) => {
		const response = page.waitForResponse((r) => r.request().method() === 'POST' && /updateResource|deleteResources/.test(r.url()));
		await act();
		expect(await (await response).text()).toContain('acl_res_protected');
		await expect(message.last()).toBeVisible();
	};

	await rejected(async () => {
		await row.getByRole('button', { name: 'Sil' }).click();
		await page.locator('dialog[open]').getByRole('button', { name: 'Sil' }).click();
	});
	await rejected(async () => {
		await row.getByRole('gridcell').nth(headers.indexOf('Aktif')).click();
		await page.keyboard.press('Enter');
	});
	await rejected(async () => {
		await row.getByRole('gridcell').nth(headers.indexOf('Adres')).click();
		await page.keyboard.press('Enter');
		await page.keyboard.press('Control+a');
		await page.keyboard.type('/app/developments/components/toggler');
		await page.keyboard.press('Enter');
	});
	const [after] = await list('acl_resources', `key = "${PROTECTED}"`);
	expect(after).toEqual(before);
	await page.context().close();
});

test('bağlantıyla açılan kayıt: liste yüklenirken spinner ("bulunamadı" değil), sonra form; olmayan kayıtta "bulunamadı"', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	const [resource] = await list('acl_resources', 'key = "settings.acl.resources"');
	const cases = [
		{ url: URL, remote: /\/_app\/remote\/[^?]*getResources/, id: resource.id },
		{ url: '/app/settings/accounts/roles', remote: /\/_app\/remote\/[^?]*getRoles/, id: await roleOf('user') }
	];
	for (const { url, remote, id } of cases) {
		await page.route(remote, async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 2000));
			await route.continue();
		});
		await page.goto(`${url}#cmd=update&id=${id}`);
		await expect(drawer(page).getByRole('status').filter({ hasText: 'Yükleniyor' })).toBeVisible();
		await expect(drawer(page).getByText('Sayfa bulunamadı!')).toHaveCount(0);
		await expect(drawer(page).getByRole('button', { name: 'Güncelle' })).toBeVisible();
		await expect(page.locator('main')).toHaveCount(1); // drawer ikinci bir <main> açmaz
		await page.unroute(remote);
		await page.goto('/app');
		await page.goto(`${url}#cmd=update&id=yokyokyokyokyok`);
		await expect(drawer(page).getByText('Sayfa bulunamadı!')).toBeVisible();
	}
	await page.context().close();
});
