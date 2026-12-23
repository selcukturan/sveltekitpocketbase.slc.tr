import { test, expect, type Page, type Request } from '@playwright/test';
import { superuserLogin, api, list, remove, roleOf, createUser, loginAs, PB, PASSWORD } from './helpers/pb-admin.ts';

// İzin ekranı (Ayarlar → Yetkiler → İzinler) ve izinlerin gerçekten uygulanması.
// Geliştirme superuser'ı (migration 1757071369) ile iki geçici kullanıcı oluşturulur: yönetici (Admin rolü) ve hedef
// (User rolü). Test sonunda silinirler; kişisel izin satırları da onlarla silinir (cascade). Rol satırına dokunan test
// hücreyi eski hâline döndürür ve yine de bir şey kalırsa temizler.
const URL = '/app/settings/acl/permissions';

// Satırlar sanal kaydırmayla çizilir: ekrana sığmayan satır DOM'da yoktur. Kaynak eklenince de (ör. bu depoyu temel alan
// uygulamaların modülleri) aranan satırlar çizilsin diye pencere yüksek tutulur; loginAs ile açılan sayfalara da uygulanır.
test.use({ viewport: { width: 1280, height: 2600 } });

const stamp = Date.now();
const admin = { email: `acl-admin-${stamp}@test.slc`, id: '' };
const target = { email: `acl-target-${stamp}@test.slc`, id: '', label: `Hedef ${stamp}` };
const ids: Record<string, string> = {}; // kaynak/işlem anahtarı → id

test.beforeAll(async () => {
	await superuserLogin();
	admin.id = await createUser(admin.email, `Yönetici ${stamp}`, await roleOf('admin'));
	target.id = await createUser(target.email, target.label, await roleOf('user'));
	for (const r of await list('acl_resources', 'key = "data_table.crud.simple"')) ids['simple'] = r.id;
	for (const a of await list('acl_actions', 'key != ""')) ids[String(a.key)] = a.id;
	ids['userRole'] = await roleOf('user');
});

test.afterAll(async () => {
	for (const u of [admin, target]) if (u.id) await remove('sys_users', u.id);
	// Rol testi hücreyi geri alır; yarıda kaldıysa satır burada silinir
	for (const p of await list('acl_permissions', `role = "${ids['userRole']}" && resource = "${ids['simple']}" && action = "${ids['export']}"`)) {
		await remove('acl_permissions', p.id);
	}
});

// Matris (DataTable): satır = kaynak, kolon = işlem (kolon başlık adından bulunur: işlem listesi veritabanından gelir).
// Hücredeki işaretin data-state'i: allow | deny | inherit-allow | inherit-off
const cell = async (page: Page, resource: string, action: string) => {
	const headers = (await page.getByRole('columnheader').allTextContents()).map((h) => h.trim());
	const index = headers.indexOf(action);
	expect(index, `${action} kolonu`).toBeGreaterThan(0);
	return page
		.getByRole('row')
		.filter({ has: page.getByRole('gridcell', { name: resource, exact: true }) })
		.getByRole('gridcell')
		.nth(index);
};
const stateOf = async (page: Page, resource: string, action: string) => (await cell(page, resource, action)).locator('[data-state]');
const chooseSubject = async (page: Page, label: string) => {
	await page.getByRole('combobox', { name: 'Kime' }).click();
	await page.getByRole('option', { name: label, exact: true }).click();
};
// Hücrede Enter → açılır liste → değer ('' = belirtilmemiş) → Enter ile kaydet
// Hücre aktif olana kadar tıklanır; düzenleyici yalnızca hedef hücrede aranır; kayıt isteği gidene kadar yinelenir.
// Değer zaten istenen değerse çağrılmamalı (istek gitmez). Tam suite'in yükünde nadiren arayüz tazelenen veriyi
// göstermiyor (bkz. docs/tr/todo.md).
const setCell = async (page: Page, resource: string, action: string, value: '' | 'allow' | 'deny') => {
	const target = await cell(page, resource, action);
	await expect(async () => {
		await target.click();
		await expect(target).toHaveAttribute('data-active', 'true', { timeout: 1000 });
		await page.keyboard.press('Enter');
		const editor = target.locator('select.slc-table-editor');
		await editor.selectOption(value, { timeout: 2000 });
		const saved = page.waitForRequest((r) => r.url().includes('setPermissions'), { timeout: 3000 });
		await editor.press('Enter');
		await saved;
	}).toPass({ intervals: [500], timeout: 20_000 });
};

test('demo kullanıcı ekranı görür ama değiştiremez (yalnızca görüntüleme)', async ({ page }) => {
	await page.goto(URL);
	await expect(page.getByTestId('acl-matrix')).toBeVisible();
	await expect(page.getByText('Yetkileri değiştirme izniniz yok')).toBeVisible();
	await expect(await stateOf(page, 'Basit CRUD', 'Silme')).toHaveAttribute('data-state', 'allow'); // Herkes'in kendi satırı
	await (await cell(page, 'Basit CRUD', 'Silme')).click();
	await page.keyboard.press('Enter');
	await expect(page.locator('select.slc-table-editor')).toHaveCount(0); // düzenleyici açılmaz
	await expect(page.getByRole('navigation', { name: 'Ayarlar' }).getByRole('link', { name: 'İzinler' })).toBeVisible();
});

test('yönetici kişisel engel verir: satır yazılır, hedef kullanıcının isteği sunucuda reddedilir; kaldırınca açılır', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);

	// Sunucu kontrolünü doğrudan denemek için getList isteğinin adresi (yöneticinin oturumunda yakalanır)
	const listRequest = page.waitForRequest(/\/_app\/remote\/[^?]*getList/);
	await page.goto('/app/data-table/crud/simple');
	const listUrl = (await listRequest).url();

	await page.goto(URL);
	await expect(page.getByText('Yetkileri değiştirme izniniz yok')).toHaveCount(0);
	await chooseSubject(page, `Kullanıcı: ${target.label}`);

	await expect(await stateOf(page, 'Basit CRUD', 'Listeleme')).toHaveAttribute('data-state', 'inherit-allow'); // Herkes'ten
	await setCell(page, 'Basit CRUD', 'Listeleme', 'deny');
	await expect(await stateOf(page, 'Basit CRUD', 'Listeleme')).toHaveAttribute('data-state', 'deny');
	await expect.poll(async () => (await simpleRows(target.id)).map((r) => r.effect)).toEqual(['deny']);

	const targetPage = await loginAs(browser, target.email);
	const body = (await (await targetPage.request.get(listUrl)).json()) as { type: string; error?: { status: number; message: string } };
	expect(body.type).toBe('error');
	expect(body.error).toMatchObject({ status: 403, message: 'error_forbidden' });

	// Belirtilmemiş: satır silinir, hedef tekrar okuyabilir
	await setCell(page, 'Basit CRUD', 'Listeleme', '');
	await expect(await stateOf(page, 'Basit CRUD', 'Listeleme')).toHaveAttribute('data-state', 'inherit-allow');
	await expect.poll(() => simpleRows(target.id)).toEqual([]);
	expect(((await (await targetPage.request.get(listUrl)).json()) as { type: string }).type).toBe('result');

	await targetPage.context().close();
	await page.context().close();
});

test('yapıştırma: bir hücre birden çok hücreye tek istekte yazılır; geçersiz değer kaydedilmez', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto(URL);
	await chooseSubject(page, `Kullanıcı: ${target.label}`);
	await expect(await stateOf(page, 'Basit CRUD', 'Oluşturma')).toHaveAttribute('data-state', 'inherit-allow');

	// Oluşturma … Silme (3 hücre) seçilir, panodaki tek değer hepsine yazılır
	let saves = 0;
	page.on('request', (r) => r.url().includes('setPermissions') && saves++);
	await page.evaluate(() => navigator.clipboard.writeText('deny'));
	await (await cell(page, 'Basit CRUD', 'Oluşturma')).click();
	await page.keyboard.press('Shift+ArrowRight');
	await page.keyboard.press('Shift+ArrowRight');
	await page.keyboard.press('Control+v');
	for (const action of ['Oluşturma', 'Güncelleme', 'Silme']) await expect(await stateOf(page, 'Basit CRUD', action)).toHaveAttribute('data-state', 'deny');
	await expect.poll(async () => (await simpleRows(target.id)).length).toBe(3);
	expect(saves).toBe(1);

	// Geçersiz metin: kaydedilmez, uyarı
	await page.evaluate(() => navigator.clipboard.writeText('evet'));
	await (await cell(page, 'Basit CRUD', 'Dışa aktarma')).click();
	await page.keyboard.press('Control+v');
	await expect(page.getByText(/geçersiz/i).last()).toBeVisible();
	await expect(await stateOf(page, 'Basit CRUD', 'Dışa aktarma')).toHaveAttribute('data-state', 'inherit-allow');
	expect((await simpleRows(target.id)).length).toBe(3);

	await page.context().close();
});

// Hedef kullanıcının Basit CRUD satırları
const simpleRows = (userId: string) => list('acl_permissions', `user = "${userId}" && resource = "${ids['simple']}"`);

test('rol satırında engel yok (seçenek de yapıştırma da); erişim yoksa sayfa ve menü kapanır', async ({ browser }) => {
	const page = await loginAs(browser, admin.email);
	await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto(URL);
	await chooseSubject(page, 'Rol: User 1');
	await expect(await stateOf(page, 'Basit CRUD', 'Dışa aktarma')).toHaveAttribute('data-state', /^inherit/);

	await (await cell(page, 'Basit CRUD', 'Dışa aktarma')).click();
	await page.keyboard.press('Enter');
	await expect(page.locator('select.slc-table-editor option')).toHaveText(['—', 'İzin']); // Engel yok
	await page.keyboard.press('Escape');

	await setCell(page, 'Basit CRUD', 'Dışa aktarma', 'allow');
	await expect(await stateOf(page, 'Basit CRUD', 'Dışa aktarma')).toHaveAttribute('data-state', 'allow');
	await expect
		.poll(async () => (await list('acl_permissions', `role = "${ids['userRole']}" && resource = "${ids['simple']}" && action = "${ids['export']}"`)).length)
		.toBe(1);
	await setCell(page, 'Basit CRUD', 'Dışa aktarma', '');
	await expect.poll(() => list('acl_permissions', `role = "${ids['userRole']}" && resource = "${ids['simple']}" && action = "${ids['export']}"`)).toEqual([]);

	// Hızlı art arda (İzin → boş, birincinin yanıtı beklenmeden): kayıtlar sırayla gider, sonda satır kalmaz
	// (yalnızca bu adımda gönderilen isteklerin yanıtları beklenir; önceki adımın geç gelen yanıtı sayılmaz)
	const sent: Request[] = [];
	page.on('request', (r) => r.url().includes('setPermissions') && sent.push(r));
	await setCell(page, 'Basit CRUD', 'Dışa aktarma', 'allow');
	await setCell(page, 'Basit CRUD', 'Dışa aktarma', '');
	await expect.poll(() => sent.length).toBe(2);
	await Promise.all(sent.map((r) => r.response()));
	expect(await list('acl_permissions', `role = "${ids['userRole']}" && resource = "${ids['simple']}" && action = "${ids['export']}"`)).toEqual([]);

	await page.evaluate(() => navigator.clipboard.writeText('deny'));
	await (await cell(page, 'Basit CRUD', 'Dışa aktarma')).click();
	await page.keyboard.press('Control+v');
	await expect(page.getByText(/geçersiz/i).last()).toBeVisible();
	await expect(await stateOf(page, 'Basit CRUD', 'Dışa aktarma')).not.toHaveAttribute('data-state', 'deny');

	// Kişisel erişim engeli: hedefin menüsünde Basit CRUD yok, adresinde 403 görünümü
	await chooseSubject(page, `Kullanıcı: ${target.label}`);
	await setCell(page, 'Basit CRUD', 'Erişim', 'deny');
	await expect(await stateOf(page, 'Basit CRUD', 'Erişim')).toHaveAttribute('data-state', 'deny');
	// Önizleme: erişim yoksa diğer işlemler de kapalı
	await expect(await stateOf(page, 'Basit CRUD', 'Dışa aktarma')).toHaveAttribute('data-state', 'inherit-off');

	const targetPage = await loginAs(browser, target.email);
	await targetPage.goto('/app/data-table/crud/simple');
	await expect(targetPage.getByTestId('forbidden')).toBeVisible();
	await expect(targetPage.getByRole('navigation', { name: 'Veri Tablosu' }).getByRole('link', { name: 'Basit CRUD' })).toHaveCount(0);

	await targetPage.context().close();
	await page.context().close();
});

test('ara seviyeli role (150) verilen izin hedef kullanıcıda işler; kullanıcı yalnızca kendi rolünü okur; 1–99 arası rol demo sayılır', async ({ browser }) => {
	const create = async (collection: string, data: Record<string, unknown>) =>
		(await api(`collections/${collection}/records`, { method: 'POST', body: JSON.stringify(data) })) as { id: string };
	const role = (type: string, level: number) =>
		create('acl_roles', { type, level, status: 'active', label: `Rol ${level} ${stamp}`, search_label: `rol ${level} ${stamp}` });
	const denied = 'Yetkileri değiştirme izniniz yok';
	const made: [string, string][] = []; // silinecekler, oluşturulma sırasıyla

	try {
		const middle = await role('user', 150);
		made.push(['acl_roles', middle.id]);
		const demo = await role('demo', 50);
		made.push(['acl_roles', demo.id]);
		const email = `acl-middle-${stamp}@test.slc`;
		made.push(['sys_users', await createUser(email, `Ara ${stamp}`, middle.id)]);
		const demoEmail = `acl-demo50-${stamp}@test.slc`;
		made.push(['sys_users', await createUser(demoEmail, `Demo50 ${stamp}`, demo.id)]);

		const page = await loginAs(browser, email);
		await page.goto(URL);
		await expect(page.getByText(denied)).toBeVisible(); // güncelleme Herkes'e verilmemiştir

		const [resource] = await list('acl_resources', 'key = "settings.acl.permissions"');
		const permission = await create('acl_permissions', {
			resource: resource.id,
			action: ids['update'],
			role: middle.id,
			effect: 'allow',
			label: `Ara ${stamp}`,
			search_label: `ara ${stamp}`
		});
		made.push(['acl_permissions', permission.id]);
		await page.reload();
		await expect(page.getByTestId('acl-matrix')).toBeVisible();
		await expect(page.getByText(denied)).toHaveCount(0);
		await page.context().close();

		// PocketBase kuralı: kendi rolü okunur, diğerleri okunmaz
		const login = await fetch(`${PB}/api/collections/sys_users/auth-with-password`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identity: email, password: PASSWORD })
		});
		const { token } = (await login.json()) as { token: string };
		const roles = (await (await fetch(`${PB}/api/collections/acl_roles/records`, { headers: { Authorization: token } })).json()) as { items: { id: string }[] };
		expect(roles.items.map((r) => r.id)).toEqual([middle.id]);

		// Seviyesi 0 olmayan demo rolü de demo sayılır (bildirim gönderme kapalı)
		const demoPage = await loginAs(browser, demoEmail);
		await demoPage.goto('/app/developments/components/notifications');
		await expect(demoPage.getByText('Demo hesabı tüm ziyaretçilerde ortak')).toBeVisible();
		await demoPage.context().close();
	} finally {
		for (const [collection, id] of made.reverse()) await remove(collection, id);
	}
});

test('seviye tavanı: yönetici kendinden yüksek rolün ve kullanıcının iznini değiştiremez (ekran, sunucu, PocketBase)', async ({ browser }) => {
	const superadmin = await roleOf('superadmin');
	const high = await createUser(`acl-high-${stamp}@test.slc`, `Yüksek ${stamp}`, superadmin);
	// Ekran açıldıktan sonra yükselen kullanıcı: istemci düzenlemeye izin verir, sunucu reddeder
	const raised = await createUser(`acl-raised-${stamp}@test.slc`, `Yükselen ${stamp}`, ids['userRole']);
	try {
		const page = await loginAs(browser, admin.email);
		await page.goto(URL);
		const ceiling = page.getByText('Kendi seviyenizden yüksek bir rolün ya da kullanıcının izinlerini değiştiremezsiniz.');
		await expect(page.getByTestId('acl-matrix')).toBeVisible();
		await expect(ceiling).toHaveCount(0);
		for (const label of ['Rol: Super Admin 1', `Kullanıcı: Yüksek ${stamp}`]) {
			await chooseSubject(page, label);
			await expect(ceiling).toBeVisible();
			await (await cell(page, 'Basit CRUD', 'Listeleme')).click();
			await page.keyboard.press('Enter');
			await expect(page.locator('select.slc-table-editor')).toHaveCount(0);
		}

		await chooseSubject(page, `Kullanıcı: Yükselen ${stamp}`);
		await expect(ceiling).toHaveCount(0);
		await api(`collections/sys_users/records/${raised}`, { method: 'PATCH', body: JSON.stringify({ role: [superadmin] }) });
		await setCell(page, 'Basit CRUD', 'Listeleme', 'deny');
		await expect(ceiling.last()).toBeVisible(); // bildirim
		expect(await simpleRows(raised)).toEqual([]);
		await page.context().close();

		// PocketBase kuralları (sunucuyu atlayarak)
		const login = await fetch(`${PB}/api/collections/sys_users/auth-with-password`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identity: admin.email, password: PASSWORD })
		});
		const { token } = (await login.json()) as { token: string };
		const as = (method: string, path: string, body?: unknown) =>
			fetch(`${PB}/api/collections/acl_permissions/records${path}`, {
				method,
				headers: { 'Content-Type': 'application/json', Authorization: token },
				body: JSON.stringify(body)
			});
		const row = (subject: Record<string, string>) => ({ resource: ids['simple'], action: ids['list'], effect: 'allow', ...subject });
		expect((await as('POST', '', row({ user: high, effect: 'deny' }))).ok).toBe(false);
		expect((await as('POST', '', row({ role: superadmin }))).ok).toBe(false);
		const own = await as('POST', '', row({ user: target.id }));
		expect(own.ok, await own.clone().text()).toBe(true);
		const { id } = (await own.json()) as { id: string };
		expect((await as('PATCH', `/${id}`, { user: high })).ok).toBe(false); // özne değişmez
		expect((await as('PATCH', `/${id}`, { effect: 'deny' })).ok).toBe(true);
		expect((await as('DELETE', `/${id}`)).ok).toBe(true);
		const [existing] = await list('acl_permissions', `role = "${superadmin}"`);
		expect((await as('DELETE', `/${existing.id}`)).ok).toBe(false);
	} finally {
		for (const id of [high, raised]) await remove('sys_users', id);
	}
});

test('özne değişirken listeye kaynak eklenir ya da çıkarsa: tablo ekrandaki kaydı düzenler (satırlar ile veri ayrışmaz)', async ({ browser }) => {
	const label = `Kayma ${stamp}`;
	const userId = await createUser(`acl-shift-${stamp}@test.slc`, label, ids['userRole']);
	let extra = '';
	try {
		const page = await loginAs(browser, admin.email);
		await page.goto(URL);
		const ceiling = page.getByText('Kendi seviyenizden yüksek bir rolün ya da kullanıcının izinlerini değiştiremezsiniz.');
		// Hata her turda çıkmıyordu: ekleme ve silme dönüşümlü birkaç kez
		for (let round = 0; round < 8; round++) {
			await chooseSubject(page, 'Rol: Super Admin 1');
			await expect(ceiling).toBeVisible();
			await (await cell(page, 'Basit CRUD', 'Listeleme')).click();
			if (extra) {
				await remove('acl_resources', extra);
				extra = '';
			} else {
				const body = { key: `zz_e2e_shift_${stamp}`, label: 'E2E kayma', kind: 'feature', sort: 0, active: true, actions: [ids['access']] };
				extra = (await api('collections/acl_resources/records', { method: 'POST', body: JSON.stringify(body) })).id;
			}
			await chooseSubject(page, `Kullanıcı: ${label}`);
			await expect(ceiling).toHaveCount(0);
			const target = await cell(page, 'Basit CRUD', 'Listeleme');
			const editor = target.locator('select.slc-table-editor');
			await expect(async () => {
				await target.click();
				await page.keyboard.press('Enter');
				await expect(editor).toBeVisible({ timeout: 1000 });
			}).toPass({ timeout: 6000 });
			await page.keyboard.press('Escape');
			await expect(editor).toHaveCount(0);
		}
		await page.context().close();
	} finally {
		if (extra) await remove('acl_resources', extra);
		await remove('sys_users', userId);
	}
});

test('sırada bekleyen değişiklik: özne bu arada değişirse yeni öznenin tablosunda görünmez, eski özneye yazılır', async ({ browser }) => {
	const label = `Sıra ${stamp}`; // kendi kullanıcısı: önceki testler ortak hedefin izinlerini değiştirir
	const userId = await createUser(`acl-queue-${stamp}@test.slc`, label, ids['userRole']);
	const page = await loginAs(browser, admin.email);
	await page.goto(URL);
	await chooseSubject(page, `Kullanıcı: ${label}`);
	const actions = ['Listeleme', 'Dışa aktarma'];
	for (const action of actions) await expect(await stateOf(page, 'Basit CRUD', action)).toHaveAttribute('data-state', 'inherit-allow');

	// Kayıtlar yavaş: ikinci değişiklik birincinin yanıtını sırada bekler
	let sent = 0;
	await page.route(/setPermissions/, async (route) => {
		sent++;
		await new Promise((resolve) => setTimeout(resolve, 2500));
		await route.continue();
	});
	for (const action of actions) {
		const target = await cell(page, 'Basit CRUD', action);
		await target.click();
		await page.keyboard.press('Enter');
		await target.locator('select.slc-table-editor').selectOption('deny');
		await page.keyboard.press('Enter');
	}
	await chooseSubject(page, 'Herkes');
	const everyone = await stateOf(page, 'Basit CRUD', 'Dışa aktarma');
	await expect(everyone).toHaveAttribute('data-state', 'allow');
	await expect.poll(() => sent).toBe(2); // ikinci istek yolda, ekranda Herkes açık
	await page.waitForTimeout(300); // geçici değer uygulansaydı bu arada çizilirdi (yanıt 2,5 sn sonra)
	expect(await everyone.getAttribute('data-state')).toBe('allow');

	await expect.poll(async () => (await simpleRows(userId)).map((r) => r.effect)).toEqual(['deny', 'deny']);
	await remove('sys_users', userId); // izin satırları cascade ile silinir
	await page.context().close();
});
