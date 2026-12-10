import { test, expect } from '@playwright/test';
import { setPreference } from './helpers/session';

// Sayfa başlığındaki Belge ve Kod bağlantıları (app/docs.ts): belge seçili dilin klasörüne ve o dildeki başlığa,
// kod sayfanın klasörüne gider. Tabloda olmayan sayfada (loglar) bağlantı yok; belgesi olmayan sayfada yalnızca Kod.
const GH = 'https://github.com/selcukturan/sveltekitpocketbase.slc.tr';

test('belge bağlantısı dil tercihine göre değişir', async ({ page }) => {
	await page.goto('/app/developments/components/colors');
	await expect(page.getByRole('link', { name: 'Belge' })).toHaveAttribute('href', `${GH}/blob/main/docs/tr/d02_layout.md#renk-sistemi`);
	await setPreference(page.context(), 'slc_lang', 'en');
	await page.reload();
	await expect(page.getByRole('link', { name: 'Docs' })).toHaveAttribute('href', `${GH}/blob/main/docs/en/d02_layout.md#color-system`);
	await expect(page.getByRole('link', { name: 'Code' })).toHaveAttribute('href', `${GH}/tree/main/src/routes/(app)/app/developments/components/colors`);
});

test('başlığı olmayan tablo sayfasında bağlantılar eylemlerin yanında', async ({ page }) => {
	await page.goto('/app/data-table/crud/simple');
	await expect(page.getByRole('link', { name: 'Belge' })).toHaveAttribute('href', `${GH}/blob/main/docs/tr/d00_core.md#yeni-bir-crud-sayfası-eklemek`);
	await expect(page.getByRole('link', { name: 'Kod' })).toBeVisible();
});

test('belgesi olmayan sayfada yalnızca Kod', async ({ page }) => {
	await page.goto('/app/developments/components/icons');
	await expect(page.getByRole('link', { name: 'Kod' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Belge' })).toHaveCount(0);
});

test('ayar sayfalarında belge bağlantısı', async ({ page }) => {
	const cases: [string, string][] = [
		['/app/settings/system/application', 'd02_layout.md#uygulama-ayarları'],
		['/app/settings/accounts/users', 'd02_layout.md#kullanıcılar-ve-roller'],
		['/app/settings/accounts/roles', 'd02_layout.md#kullanıcılar-ve-roller'],
		['/app/settings/acl/permissions', 'd02_layout.md#yetki-ekranı-3d'],
		['/app/settings/acl/resources', 'd02_layout.md#kaynak-ve-işlem-düzenleme-3e'],
		['/app/settings/acl/actions', 'd02_layout.md#kaynak-ve-işlem-düzenleme-3e'],
		['/app/settings', 'd02_layout.md#yetki-sistemi']
	];
	for (const [url, doc] of cases) {
		await page.goto(url);
		await expect(page.getByRole('link', { name: 'Belge' })).toHaveAttribute('href', `${GH}/blob/main/docs/tr/${doc}`);
		await expect(page.getByRole('link', { name: 'Kod' })).toBeVisible();
	}
});

test('tabloda olmayan sayfada bağlantı yok', async ({ page }) => {
	await page.goto('/app/logs');
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Kod' })).toHaveCount(0);
	await expect(page.getByRole('link', { name: 'Belge' })).toHaveCount(0);
});
