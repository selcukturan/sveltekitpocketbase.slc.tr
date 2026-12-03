import { test as setup, expect } from '@playwright/test';

// Login sayfasında demo kullanıcı bilgileri hazır gelir; yalnızca "Giriş"e tıklanır ve oturum kaydedilir.
setup('giriş yap', async ({ page }) => {
	// Testler Türkçe arayüzle yazıldı: dil tercihi 'tr' kaydedilir (uygulamanın varsayılanı 'en')
	await page.addInitScript(() => localStorage.setItem('slc:lang', 'tr'));
	await page.goto('/login');
	await page.getByRole('button', { name: 'Giriş' }).click();
	await expect(page).not.toHaveURL(/\/login/);
	await page.context().storageState({ path: 'tests/e2e/.auth/user.json' });
});
