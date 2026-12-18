import { test, expect } from '@playwright/test';
import { superuserLogin, list, remove, createUser, roleOf, loginAs } from './helpers/pb-admin';
import { toast } from './helpers/toast';

// Geliştirme → Bileşenler: kendine bildirim (demo kullanıcısınınki: demo-quota.spec.ts), sayfa içi form, kayıt görüntüleme etiketleri, bölüm dizini.
// Testler yalnızca kendi oluşturduklarını siler.

test.beforeAll(superuserLogin);

test('bileşenler girişi: sayfalar kart olarak; kaldırılan sayfalar yok', async ({ page }) => {
	await page.goto('/app/developments/components');
	const main = page.getByRole('main');
	for (const name of ['İkonlar', 'Renkler', 'Girdiler', 'Form', 'Bildirimler', 'Drawer', 'Drawer Form', 'Sayfalama']) {
		await expect(main.getByRole('link', { name: new RegExp(`^${name}(?! Form)`) })).toBeVisible(); // "Drawer", "Drawer Form" ile karışmasın
	}
	await expect(main.getByRole('link', { name: /Remote Functions|Ağaç/ })).toHaveCount(0);
	await main.getByRole('link', { name: /^Girdiler/ }).click();
	await expect(page).toHaveURL(/\/app\/developments\/components\/inputs$/);
});

test('bildirimler: kullanıcı kendine başlık ve mesajla bildirim gönderir, üst çubuktaki panele düşer', async ({ browser }) => {
	// Başlık ve mesaj demo kullanıcısına kapalı: demo dışı geçici kullanıcı (user rolü)
	const stamp = Date.now();
	const title = `e2e-bildirim-${stamp}`;
	const email = `notif-user-${stamp}@test.slc`;
	const userId = await createUser(email, `Bildirim ${stamp}`, await roleOf('user'));
	try {
		const page = await loginAs(browser, email);
		await page.goto('/app/developments/components/notifications');
		await page.getByLabel('Başlık').fill(title);
		await page.getByLabel('Mesaj').fill('Satır 1\nSatır 2');
		await page.getByRole('button', { name: 'Gönder' }).click();
		await expect(toast(page, 'Bildirim gönderildi')).toBeVisible();
		await expect(page.getByLabel('Başlık')).toHaveValue(''); // form temizlenir

		await page
			.getByRole('banner')
			.getByRole('button', { name: /Bildirimler/ })
			.click();
		await expect(page.getByText(title).first()).toBeVisible(); // panelde ve canlı bildirim toast'unda
		await page.context().close();
	} finally {
		for (const item of await list('sys_notification', `title = "${title}"`)) await remove('sys_notification', item.id);
		await remove('sys_users', userId);
	}
});

test('form: sayfa içi kayıt Basit CRUD koleksiyonuna eklenir; görüntülemede alan etiketleri', async ({ page }) => {
	const text = `e2e-form-${Date.now()}`;
	await page.goto('/app/developments/components/form');
	await page.getByLabel('Metin (Gerekli)').fill(text);
	await page.getByLabel('E-posta').fill('e2e@slc.tr');
	await page.getByRole('button', { name: 'Oluştur' }).click();
	const status = page.getByRole('status').filter({ hasText: 'Kayıt oluşturuldu' });
	await expect(status).toBeVisible();
	await expect(page.getByLabel('Metin (Gerekli)')).toHaveValue('');

	const [record] = await list('demo_crud', `text_required = "${text}"`);
	expect(record).toEqual(expect.objectContaining({ email_optional: 'e2e@slc.tr' }));

	try {
		// Basit CRUD'da görüntüle: etiketler tablo tanımından, sistem alanları gizli
		await status.getByRole('link', { name: "Basit CRUD'da aç" }).click();
		const view = page.getByRole('dialog').filter({ hasText: record.id });
		await expect(view.getByText('Metin (Gerekli)', { exact: true })).toBeVisible();
		await expect(view.getByText(text)).toBeVisible();
		await expect(view.getByText('E-posta', { exact: true })).toBeVisible();
		await expect(view.getByText('collectionId')).toHaveCount(0);
		await expect(view.getByText('search_label')).toHaveCount(0);
		await expect(view.getByText('text_required', { exact: true })).toHaveCount(0);
	} finally {
		await remove('demo_crud', record.id);
	}
});

test("toast: sayfa ve uygulama toaster'ı türleri gösterir; hepsini kapat temizler", async ({ page }) => {
	await page.goto('/app/developments/components/toast');
	const pageSection = page.getByRole('region', { name: "Sayfa toast'u" });
	await pageSection.getByRole('button', { name: 'Başarılı', exact: true }).click();
	await expect(toast(page, 'Örnek bildirim metni.').first()).toBeVisible();
	await pageSection.getByRole('button', { name: 'Hepsini kapat' }).click();
	await expect(toast(page, 'Örnek bildirim metni.')).toHaveCount(0);

	await page.getByRole('region', { name: "Uygulama toast'u" }).getByRole('button', { name: 'Hata', exact: true }).click();
	await expect(toast(page, 'Örnek bildirim metni.').first()).toBeVisible();
});

test('toggler: konumdan ve dışarıdan açılır, seçim kapatır', async ({ page }) => {
	await page.goto('/app/developments/components/toggler');
	await page.getByRole('button', { name: 'bottom-start' }).click();
	await page.getByRole('button', { name: 'Ankara' }).click();
	await expect(page.getByRole('status')).toHaveText('Son seçim: Ankara');
	await expect(page.getByRole('button', { name: 'Ankara' })).toBeHidden();

	// Dış kontrol: "Aç" açık paneli kapatmaz; "Aç/kapat" açıkken kapatır, kapalıyken açar
	const external = page.getByRole('region', { name: 'Dışarıdan kontrol' });
	const panel = page.locator('.slc-toggler [popover]:popover-open'); // toaster kabı da bir popover
	const open = external.getByRole('button', { name: 'Aç', exact: true });
	const toggle = external.getByRole('button', { name: 'Aç/kapat' });
	await open.click();
	await expect(panel).toHaveCount(1);
	await open.click();
	await expect(panel).toHaveCount(1);
	await toggle.click();
	await expect(panel).toHaveCount(0);
	await toggle.click();
	await expect(panel).toHaveCount(1);
	await page.getByRole('button', { name: 'İzmir' }).click();
	await expect(page.getByRole('status')).toHaveText('Son seçim: İzmir');
	await expect(panel).toHaveCount(0);
});

test('ikonlar: arama süzer', async ({ page }) => {
	await page.goto('/app/developments/components/icons');
	const items = page.getByRole('main').getByRole('listitem');
	await expect(items.first()).toBeVisible();
	expect(await items.count()).toBeGreaterThan(30);
	await page.getByLabel('İkon ara').fill('chevron');
	await expect(items).toHaveCount(4);
	await page.getByLabel('İkon ara').fill('yok-boyle-ikon');
	await expect(page.getByText('Eşleşen ikon yok.')).toBeVisible();
});
