import { test, expect, type Page } from '@playwright/test';
import { superuserLogin, api, list, remove, roleOf, createUser, loginAs, PB, PASSWORD } from './helpers/pb-admin.ts';

// Bildirim uçları sunucuda `app.notifications` iznini denetler (notifications.remote.ts). İzinli kullanıcının
// isteği yakalanır (komut sunucuya gitmeden kesilir: kimsenin verisi değişmez), aynı istek izni engellenmiş
// kullanıcının oturumuyla tekrar gönderilir. Geçici kullanıcılar ve bildirim test sonunda silinir.
const stamp = Date.now();
const allowed = { email: `notif-allowed-${stamp}@test.slc`, id: '' };
const denied = { email: `notif-denied-${stamp}@test.slc`, id: '' };
let notificationId = '';

test.beforeAll(async () => {
	await superuserLogin();
	const role = await roleOf('user');
	allowed.id = await createUser(allowed.email, `Bildirim izinli ${stamp}`, role);
	denied.id = await createUser(denied.email, `Bildirim engelli ${stamp}`, role);
	const [resource] = await list('acl_resources', 'key = "app.notifications"');
	const [action] = await list('acl_actions', 'key = "access"');
	await api('collections/acl_permissions/records', {
		method: 'POST',
		body: JSON.stringify({ resource: resource.id, action: action.id, user: denied.id, effect: 'deny', label: 'e2e bildirim deny' })
	});
	// İzinli kullanıcıya okunmamış bir bildirim: "Tümünü okundu yap" etkin olsun
	const created = await api('collections/sys_notification/records', {
		method: 'POST',
		body: JSON.stringify({ title: `e2e ${stamp}`, message: 'e2e', type: 'notification', to: [allowed.id] })
	});
	notificationId = created.id;
	notificationCreated = created.created;
});
let notificationCreated = '';

test.afterAll(async () => {
	if (notificationId) await remove('sys_notification', notificationId);
	for (const u of [allowed, denied]) if (u.id) await remove('sys_users', u.id); // kişisel izin cascade ile silinir
});

type RemoteBody = { type: string; error?: { status: number; message: string } };

test('izni engellenen kullanıcı bildirim akışını açamaz ve komutları çalıştıramaz', async ({ browser }) => {
	const page = await loginAs(browser, allowed.email);

	// Canlı akışın adresi (sayfa açılınca zil bağlanır)
	const streamRequest = page.waitForRequest(/\/_app\/remote\/[^?]*notificationsBG/);
	await page.goto('/app');
	const streamUrl = (await streamRequest).url();

	// "Tümünü okundu yap" komutu: istek yakalanır ve kesilir
	let command: { url: string; body: string; headers: Record<string, string> } | undefined;
	await page.route(/\/_app\/remote\/[^?]*markAllNotificationsRead/, async (route) => {
		const r = route.request();
		command = { url: r.url(), body: r.postData() ?? '', headers: await r.allHeaders() };
		await route.abort();
	});
	await page
		.getByRole('banner')
		.getByRole('button', { name: /Bildirimler/ })
		.first()
		.click();
	await page.getByRole('button', { name: 'Tümünü okundu yap' }).click();
	await expect.poll(() => command).toBeDefined();

	const other: Page = await loginAs(browser, denied.email);
	await expect(other.getByRole('banner').getByRole('button', { name: /Bildirimler/ })).toHaveCount(0); // arayüzde de yok

	const send = () => other.request.post(command!.url, { data: command!.body, headers: { 'content-type': command!.headers['content-type'] ?? 'application/json' } });
	const commandBody = (await (await send()).json()) as RemoteBody;
	expect(commandBody.type).toBe('error');
	expect(commandBody.error).toMatchObject({ status: 403, message: 'error_forbidden' });

	const stream = await other.request.get(streamUrl);
	expect(await stream.text()).toContain('error_forbidden');

	await other.context().close();
	await page.context().close();
});

test('bildirim saati uygulama saat diliminde (config.timezone), tarayıcınınkinde değil', async ({ browser }) => {
	// Tarayıcı New York'ta: uygulama saat dilimi (Europe/Istanbul) kullanılmasaydı saat 7–8 saat geri görünürdü
	const page = await loginAs(browser, allowed.email, { timezoneId: 'America/New_York' });
	await page
		.getByRole('banner')
		.getByRole('button', { name: /Bildirimler/ })
		.first()
		.click();
	const istanbul = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Istanbul' });
	const expected = istanbul.format(Date.parse(notificationCreated.replace(' ', 'T')));
	await expect(page.locator('.popover:popover-open').filter({ hasText: `e2e ${stamp}` })).toContainText(expected);
	await page.context().close();
});

test('silinmiş bildirimi işaretlemek 404 döner (500 "Internal Error" değil)', async ({ browser }) => {
	const title = `e2e silinecek ${stamp}`;
	const gone = await api('collections/sys_notification/records', {
		method: 'POST',
		body: JSON.stringify({ title, message: 'e2e', type: 'notification', to: [allowed.id] })
	});
	const page = await loginAs(browser, allowed.email);
	try {
		await page
			.getByRole('banner')
			.getByRole('button', { name: /Bildirimler/ })
			.first()
			.click();
		const row = page
			.locator('.popover:popover-open div')
			.filter({ hasText: title })
			.filter({ has: page.getByRole('button', { name: 'Okundu olarak işaretle' }) })
			.last();
		await expect(row).toBeVisible();
		// Komut sunucuya varmadan kayıt başka yerden silinir
		await page.route(/\/_app\/remote\/[^?]*updateNotificationReadStatus/, async (route) => {
			await remove('sys_notification', gone.id);
			await route.continue();
		});
		const response = page.waitForResponse(/\/_app\/remote\/[^?]*updateNotificationReadStatus/);
		await row.getByRole('button', { name: 'Okundu olarak işaretle' }).click();
		const body = (await (await response).json()) as RemoteBody;
		expect(body.type).toBe('error');
		expect(body.error?.status).toBe(404);
	} finally {
		await page.context().close();
		const left = await list('sys_notification', `title = "${title}"`);
		for (const r of left) await remove('sys_notification', r.id);
	}
});

test("gönderen kuralla, etiketi hook'ta: başkası adına gönderilemez; from_label gönderenden yazılır (istemcinin değeri yok sayılır, ad değişince güncel)", async () => {
	// Kullanıcının kendi oturumuyla doğrudan PocketBase API'si (createRule ve pb_hooks/utils.js → applyLabels)
	const auth = await (
		await fetch(`${PB}/api/collections/sys_users/auth-with-password`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ identity: allowed.email, password: PASSWORD })
		})
	).json();
	const post = (title: string, from: string) =>
		fetch(`${PB}/api/collections/sys_notification/records`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', authorization: auth.token },
			body: JSON.stringify({ title, message: 'e2e', type: 'notification', to: [allowed.id], from, from_label: 'Sahte Ad' })
		});
	const send = async (title: string) => {
		const res = await post(title, allowed.id);
		expect(res.status, await res.clone().text()).toBe(200);
		return (await res.json()) as { id: string; from: string; from_label: string };
	};
	const ids: string[] = [];
	try {
		// Başkası adına: kural reddeder (createRule: @request.body.from = @request.auth.id)
		expect((await post(`e2e sahte ${stamp}`, denied.id)).status).toBe(400);

		const first = await send(`e2e gönderen ${stamp}`);
		ids.push(first.id);
		expect(first).toMatchObject({ from: allowed.id, from_label: `Bildirim izinli ${stamp}` });

		// Ad ve soyad değişir (label hook'ta yeniden üretilir); aynı oturumla gönderilen bildirimde etiket yeni ad
		await api(`collections/sys_users/records/${allowed.id}`, { method: 'PATCH', body: JSON.stringify({ name: 'Yeni', surname: `Ad ${stamp}` }) });
		const second = await send(`e2e gönderen 2 ${stamp}`);
		ids.push(second.id);
		expect(second).toMatchObject({ from: allowed.id, from_label: `Yeni Ad ${stamp}` });

		// Süper kullanıcının oluşturduğu bildirim (beforeAll) sistem bildirimi olarak kalır
		const [system] = await list('sys_notification', `id = "${notificationId}"`);
		expect(system).toMatchObject({ from: '', from_label: '' });

		// Panelden (süper kullanıcı) gönderen seçilince etiket kayıt hook'unda from'dan yazılır (onRecordCreate)
		const panel = await api('collections/sys_notification/records', {
			method: 'POST',
			body: JSON.stringify({ title: `e2e panel ${stamp}`, message: 'e2e', type: 'notification', to: [allowed.id], from: allowed.id })
		});
		ids.push(panel.id);
		expect(panel.from_label).toBe(`Yeni Ad ${stamp}`);
		// Güncellemede (okundu) from değişmedikçe etiket yeniden yazılmaz: gönderildiği andaki ad korunur
		const kept = await api(`collections/sys_notification/records/${first.id}`, { method: 'PATCH', body: JSON.stringify({ read_by: [allowed.id] }) });
		expect(kept.from_label).toBe(`Bildirim izinli ${stamp}`);

		// Gönderenin adı ve label'ı boşsa etiket e-postası ("Sistem" gibi görünmesin)
		await api(`collections/sys_users/records/${allowed.id}`, { method: 'PATCH', body: JSON.stringify({ name: '', surname: '', label: '' }) });
		const noName = await send(`e2e adsız ${stamp}`);
		ids.push(noName.id);
		expect(noName.from_label).toBe(allowed.email);
	} finally {
		for (const id of ids) await remove('sys_notification', id);
	}
});

test('bir bildirimi 10 kişiden fazlası kaldırabilir', async () => {
	const role = await roleOf('user');
	const users: string[] = [];
	let id = '';
	try {
		for (let i = 0; i < 11; i++) users.push(await createUser(`notif-many-${i}-${stamp}@test.slc`, `Çok ${i}`, role));
		const created = await api('collections/sys_notification/records', {
			method: 'POST',
			body: JSON.stringify({ title: `e2e çok ${stamp}`, message: 'e2e', type: 'notification', to: users, remove_by: users.slice(0, 10) })
		});
		id = created.id;
		const auth = await (
			await fetch(`${PB}/api/collections/sys_users/auth-with-password`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ identity: `notif-many-10-${stamp}@test.slc`, password: PASSWORD })
			})
		).json();
		const res = await fetch(`${PB}/api/collections/sys_notification/records/${id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json', authorization: auth.token },
			body: JSON.stringify({ 'remove_by+': users[10] })
		});
		expect(res.ok, await res.clone().text()).toBe(true);
		const [saved] = await list('sys_notification', `id = "${id}"`);
		expect(saved.remove_by).toHaveLength(11);
	} finally {
		if (id) await remove('sys_notification', id);
		for (const user of users) await remove('sys_users', user);
	}
});
