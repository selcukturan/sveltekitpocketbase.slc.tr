import { test, expect } from '@playwright/test';
import { toast } from './helpers/toast';

// Giriş hataları: hatalı bilgi sunucuda 400 (500 değil) ve çeviri anahtarı döner (guarded.remote.ts → login).
test.use({ storageState: { cookies: [], origins: [] } });

test('hatalı şifre: 400 yanıtı ve "E-posta veya şifre hatalı" bildirimi, sayfa girişte kalır', async ({ page }) => {
	await page.goto('/login');
	await page.getByLabel('E-posta').fill('demo@slc.tr');
	await page.getByLabel('Şifre').fill('yanlis-sifre-123');
	const response = page.waitForResponse(/\/_app\/remote\/[^?]*login/);
	await page.getByRole('button', { name: 'Giriş' }).click();
	const body = (await (await response).json()) as { type: string; error?: { status: number; message: string } };
	expect(body.error).toMatchObject({ status: 400, message: 'error_user_or_password_incorrect' });
	await expect(toast(page, 'E-posta veya şifre hatalı!').first()).toBeVisible();
	await expect(page).toHaveURL(/\/login$/);
});
