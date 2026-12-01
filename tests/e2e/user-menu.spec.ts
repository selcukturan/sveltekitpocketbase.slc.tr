import { test, expect } from '@playwright/test';
import { toast } from './helpers/toast';
import { expectTooltip } from './helpers/tooltip';

// Üst çubuktaki kullanıcı menüsü: WAI menu deseni (klavye), örnek öğeler, ayarlar bağlantısı; üst çubukta dil düğmesi.

test('kullanıcı menüsü klavyeyle gezilir; Esc kapatır ve odak düğmeye döner', async ({ page }) => {
	await page.goto('/app');
	const trigger = page.getByRole('banner').getByRole('button', { name: 'Kullanıcı menüsü' });
	await trigger.click();

	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	await expect(menu).toContainText('demo@slc.tr');
	const items = menu.getByRole('menuitem');
	await expect(items.first()).toBeFocused();

	await page.keyboard.press('ArrowDown');
	await expect(items.nth(1)).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp'); // baştan sona sarar
	await expect(items.last()).toBeFocused();
	await expect(items.last()).toHaveText(/Çıkış Yap/);
	await page.keyboard.press('Home');
	await expect(items.first()).toBeFocused();

	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
	await expect(trigger).toBeFocused();
});

test('örnek öğe "Yakında" bildirimi gösterir; ayarlar bağlantısı ve dil seçimi çalışır', async ({ page }) => {
	await page.goto('/app');
	const trigger = page.getByRole('banner').getByRole('button', { name: 'Kullanıcı menüsü' });

	await trigger.click();
	await page.getByRole('menuitem', { name: 'Profilim' }).click();
	await expect(page.getByRole('menu')).toBeHidden();
	await expect(toast(page, 'Bu bölüm henüz hazır değil.')).toBeVisible();

	await trigger.click();
	await page.getByRole('menuitem', { name: 'Ayarlar' }).click();
	await expect(page).toHaveURL(/\/app\/settings/);

	// Dil seçimi kullanıcı menüsünde değil, üst çubukta
	await trigger.click();
	await expect(page.getByRole('menuitem', { name: /Dil:/ })).toHaveCount(0);
	await page.keyboard.press('Escape');
});

test('üst çubukta dil düğmesi: adı bulunulan dil, ipucu geçilecek dil; tıklayınca dil değişir', async ({ page }) => {
	await page.goto('/app');
	const banner = page.getByRole('banner');
	const language = banner.getByRole('button', { name: 'Dil: Türkçe' });
	await expectTooltip(page, language, 'Switch to English');
	await language.click();
	await expect(banner.getByRole('button', { name: 'Language: English' })).toBeVisible();
	await expect(banner.getByRole('button', { name: 'Search' })).toBeVisible();
	await banner.getByRole('button', { name: 'Language: English' }).click(); // geri al
	await expect(banner.getByRole('button', { name: 'Dil: Türkçe' })).toBeVisible();
});
