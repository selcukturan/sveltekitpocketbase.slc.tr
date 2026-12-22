import { test, expect, type Page } from '@playwright/test';
import * as devalue from 'devalue';
import { PB } from './helpers/pb-admin';
import { tr } from '../../src/lib/app/localization/translations/tr';

// Yetkinin arayüze yansıması: menü veritabanından, erişilemeyen sayfada 403 görünümü, izne göre düğmeler.
// Demo kullanıcı yetki satırı yazamadığı için (yalnızca yöneticiler) getMyAccess yanıtı tarayıcıda değiştirilir:
// gerçek yanıt alınır, yalnızca etkin izinler (access) daraltılır. Sunucudaki kontrol (requirePermission) bundan
// etkilenmez; kuralları acl-access.spec.ts denetler.
type Access = Record<string, string[]>;

async function withAccess(page: Page, change: (access: Access) => void) {
	await page.route(/\/_app\/remote\/[^?]*getMyAccess/, async (route) => {
		const response = await route.fetch();
		const body = (await response.json()) as { type: string; data: string };
		const data = devalue.parse(body.data) as { _: { access: Access } };
		change(data._.access);
		await route.fulfill({ response, json: { ...body, data: devalue.stringify(data) } });
	});
}

const rail = (page: Page) => page.getByRole('navigation', { name: 'Modüller' });
const tree = (page: Page, module: string) => page.getByRole('navigation', { name: module, exact: true });
const forbidden = (page: Page) => page.getByTestId('forbidden');

test('menü veritabanından: tüm modüller; başlıklar çeviri dosyasından', async ({ page }) => {
	await page.goto('/app/data-table/crud/simple');
	for (const name of ['Ana Sayfa', 'Veri Tablosu', 'Kayıtlar', 'Geliştirme', 'Ayarlar']) {
		await expect(rail(page).getByRole('link', { name, exact: true })).toBeVisible();
	}
	await expect(tree(page, 'Veri Tablosu').getByRole('link', { name: 'Basit CRUD' })).toHaveAttribute('aria-current', 'page');
	await expect(forbidden(page)).toHaveCount(0);
});

test('erişilemeyen sayfa menüden budanır, adresine gidilirse 403 görünümü (sayfa kurulmaz)', async ({ page }) => {
	await withAccess(page, (access) => {
		delete access['data_table.demos.basic'];
		delete access['logs'];
	});
	await page.goto('/app/data-table/crud/simple');
	const dataTable = tree(page, 'Veri Tablosu');
	await expect(dataTable.getByRole('link', { name: 'Basit CRUD' })).toBeVisible();
	await expect(dataTable.getByRole('link', { name: 'Temel Kullanım' })).toHaveCount(0);
	await expect(rail(page).getByRole('link', { name: 'Kayıtlar' })).toHaveCount(0); // tek sayfalı modül

	await page.goto('/app/data-table/demos/basic');
	await expect(forbidden(page)).toBeVisible();
	await expect(page.locator('main table')).toHaveCount(0);
	await forbidden(page).getByRole('link', { name: 'Ana sayfaya dön' }).click();
	await expect(page).toHaveURL(/\/app$/);
	await expect(forbidden(page)).toHaveCount(0);
});

test('modülde erişilebilen tek sayfa kalınca ray doğrudan ona gider', async ({ page }) => {
	await withAccess(page, (access) => {
		for (const key of Object.keys(access)) if (key.startsWith('data_table.') && key !== 'data_table.crud.simple') delete access[key];
	});
	await page.goto('/app');
	await expect(rail(page).getByRole('link', { name: 'Veri Tablosu' })).toHaveAttribute('href', '/app/data-table/crud/simple');
	await page.goto('/app/data-table');
	await expect(forbidden(page)).toBeVisible(); // Giriş sayfası artık kapalı
});

test('Simple CRUD: yalnızca listeleme izni varsa oluştur, güncelle, sil düğmeleri yok; hücreler düzenlenemez', async ({ page }) => {
	await withAccess(page, (access) => {
		access['data_table.crud.simple'] = ['access', 'list'];
	});
	await page.goto('/app/data-table/crud/simple');
	const table = page.getByRole('grid');
	await expect(table.getByRole('row').nth(1)).toBeVisible();
	await expect(page.getByRole('button', { name: 'Oluştur' })).toHaveCount(0);
	await expect(table.getByRole('button', { name: 'Güncelle' })).toHaveCount(0);
	await expect(table.getByRole('button', { name: 'Sil' })).toHaveCount(0);
	await expect(table.getByRole('button', { name: 'Görüntüle' })).toHaveCount(0);

	// Hücre düzenleme kapalı: Enter düzenleyici açmaz
	await table.getByRole('gridcell').filter({ hasText: /\S/ }).nth(2).click();
	await page.keyboard.press('Enter');
	await expect(table.locator('input:not([type=checkbox]), textarea')).toHaveCount(0);
});

test('Simple CRUD: tüm izinlerle düğmeler görünür', async ({ page }) => {
	await page.goto('/app/data-table/crud/simple');
	const table = page.getByRole('grid');
	await expect(page.getByRole('button', { name: 'Oluştur' })).toBeVisible();
	await expect(table.getByRole('button', { name: 'Güncelle' }).first()).toBeVisible();
	await expect(table.getByRole('button', { name: 'Sil' }).first()).toBeVisible();
});

test('sunucu reddederse (403) hata yalnızca drawer içinde görünür, sayfa ayakta kalır; Tekrar dene yeniden ister', async ({ page }) => {
	// requirePermission'ın yanıtı (gerçek sunucuda doğrulandı: {"type":"error","error":{"status":403,"message":"error_forbidden",…}})
	let deny = true;
	await page.route(/\/_app\/remote\/[^?]*getOne/, (route) =>
		deny
			? route.fulfill({ status: 403, json: { type: 'error', error: { type: 'general', errorId: 'forbidden', status: 403, message: 'error_forbidden' } } })
			: route.continue()
	);
	await page.goto('/app/data-table/crud/simple');
	const table = page.getByRole('grid');
	await table.getByRole('button', { name: 'Görüntüle' }).first().click();
	const alert = page.getByRole('alert').filter({ hasText: 'Erişim engellendi!' });
	await expect(alert).toBeVisible();
	await expect(table).toBeVisible(); // kök hata sayfasına düşmedi

	deny = false;
	await alert.getByRole('button', { name: 'Tekrar dene' }).click();
	await expect(alert).toHaveCount(0);
	// Görüntüle: kayıt görünümü (RecordView) alanları tablo tanımındaki etiketleriyle listeler
	await expect(page.locator('dialog[open]').getByText('Metin (Gerekli)', { exact: true })).toBeVisible();
});

test('uygulama özellikleri: izin yoksa üst çubukta yenile, bildirimler, dil ve bildirimlerde "Tümünü kaldır" görünmez', async ({ page }) => {
	await page.goto('/app');
	const header = page.locator('header').first();
	await expect(header.getByRole('button', { name: /Bildirimler/ })).toBeVisible();
	await expect(header.getByRole('button', { name: 'Yenile' })).toBeVisible();
	await expect(header.getByRole('button', { name: 'Dil: Türkçe' })).toBeVisible();
	const buttons = await header.getByRole('button').count();
	// "Tümünü kaldır" yalnızca system ve developer'da (Herkes'e verilmez): demo oturumunda bildirimler açık, düğme yok
	await header.getByRole('button', { name: /Bildirimler/ }).click();
	await expect(page.getByRole('button', { name: 'Yeniden bağlan' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Tümünü kaldır' })).toHaveCount(0);
	await page.keyboard.press('Escape');

	// İzin gelince düğme görünür
	await withAccess(page, (access) => {
		access['app.notifications.remove_all'] = ['access'];
	});
	await page.reload();
	await header.getByRole('button', { name: /Bildirimler/ }).click();
	await expect(page.getByRole('button', { name: 'Tümünü kaldır' })).toBeVisible();
	await page.keyboard.press('Escape');

	await page.unrouteAll();
	await withAccess(page, (access) => {
		delete access['app.notifications'];
		delete access['app.language'];
		delete access['app.refresh'];
	});
	await page.reload();
	await expect(page.getByRole('navigation', { name: 'Modüller' })).toBeVisible();
	await expect(header.getByRole('button', { name: /Bildirimler/ })).toHaveCount(0);
	await expect(header.getByRole('button', { name: 'Yenile' })).toHaveCount(0);
	await expect(header.getByRole('button', { name: 'Dil: Türkçe' })).toHaveCount(0);
	await expect(header.getByRole('button')).toHaveCount(buttons - 3);
});

test('menüde arama erişilemeyen sayfayı göstermez', async ({ page }) => {
	await withAccess(page, (access) => {
		delete access['data_table.crud.intro'];
	});
	await page.goto('/app');
	await page.getByRole('banner').getByRole('button', { name: 'Ara' }).click();
	const palette = page.getByRole('dialog', { name: 'Ara' });
	await palette.getByRole('combobox').fill('crud');
	await expect(palette.getByRole('option', { name: /Basit CRUD/ })).toBeVisible();
	await expect(palette.getByRole('option', { name: /^Giriş.*CRUD/ })).toHaveCount(0); // CRUD › Giriş kapalı
});

test('karşılama panosu: kartlar izne göre; kart sayfaya götürür; "Sayfa ara" arama penceresini açar', async ({ page }) => {
	await page.goto('/app');
	const features = page.getByRole('region', { name: 'Öne çıkanlar' });
	await expect(page.getByRole('heading', { level: 1 })).toContainText('DemoName');
	await expect(features.getByRole('link')).toHaveCount(6);

	await page
		.getByRole('main')
		.getByRole('button', { name: /Sayfa ara/ })
		.click();
	await expect(page.getByRole('combobox')).toBeFocused();
	await page.keyboard.press('Escape');

	await features.getByRole('link', { name: /Veri tablosu/ }).click();
	await expect(page).toHaveURL(/\/app\/data-table\/demos\/basic/);

	await withAccess(page, (access) => {
		delete access['settings.acl.permissions'];
		delete access['data_table.crud.simple'];
	});
	await page.goto('/app');
	await expect(features.getByRole('link')).toHaveCount(4);
	await expect(features.getByRole('link', { name: /Yetkiler/ })).toHaveCount(0);
});

test('bölüm girişi: başlık ve sekme menüden; bölümdeki sayfalar izne göre kart olarak listelenir', async ({ page }) => {
	await page.goto('/app/settings');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ayarlar');
	// Uygulama adı ayarlardan (herkese açık okunur); boşsa çeviri dosyasındaki ad
	const settings = await (await fetch(`${PB}/api/collections/sys_settings/records/appsettings0001`)).json();
	await expect(page).toHaveTitle(`Ayarlar - ${settings.application_name || tr.app_name}`);
	const main = page.getByRole('main');
	for (const name of ['Uygulama', 'İzinler', 'Kaynaklar', 'İşlemler']) await expect(main.getByRole('link', { name, exact: true })).toBeVisible();

	await main.getByRole('link', { name: 'Kaynaklar', exact: true }).click();
	await expect(page).toHaveURL(/\/app\/settings\/acl\/resources/);

	await withAccess(page, (access) => {
		delete access['settings.acl.resources'];
	});
	await page.goto('/app/settings');
	await expect(main.getByRole('link', { name: 'İzinler', exact: true })).toBeVisible();
	await expect(main.getByRole('link', { name: 'Kaynaklar', exact: true })).toHaveCount(0);
});
