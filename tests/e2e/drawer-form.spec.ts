import { test, expect, type Page } from '@playwright/test';

// Geliştirme → Bileşenler → Drawer Form: senaryo matrisi açılır, drawer'daki durum satırı kendi değerlendirmesini gösterir.
// Burada yalnızca açılışta değişmeyen senaryolar denetlenir (boş ve dolu açılış, iki şemayla): kullanıcı dokunmadan hata ve
// değişiklik yok. Açılıştan sonra değişen veri senaryoları sayfada elle izlenir. Form hiçbir yere yazmaz.
const URL = '/app/developments/components/drawer-form';

async function open(page: Page, scenario: string, mode: string) {
	await page.locator(`button[data-scenario="${scenario}"][data-mode="${mode}"]`).click();
	await expect(page).toHaveURL(new RegExp(`cmd=${scenario}&id=${mode}`));
	await expect(page.getByTestId('dform-status')).toBeVisible();
}

test('her senaryo iki şemayla açılır; bütün girdiler drawer içinde', async ({ page }) => {
	await page.goto(URL);
	await expect(page.locator('button[data-scenario]')).toHaveCount(16);
	await open(page, 'empty', 'required');
	const drawer = page.locator('dialog[open]');
	for (const label of ['Metin', 'E-posta', 'Bağlantı (URL)', 'Parola', 'Sayı', 'Uzun Metin', 'Tarih', 'Tarih-saat', 'Dosya (Tekli)', 'Dosya (Çoklu)']) {
		await expect(drawer.getByLabel(label, { exact: true }), label).toHaveCount(1);
	}
	// Zorunlu alanın adı etiketin yıldızını da içerir ("Seçim (Tekli)*")
	for (const name of [/^Seçim \(Tekli\)/, /^Seçim \(Çoklu\)/]) await expect(drawer.getByRole('combobox', { name }), String(name)).toBeVisible();
});

for (const mode of ['optional', 'required']) {
	for (const scenario of ['empty', 'filled']) {
		test(`${scenario} açılış (${mode}): hata ve değişiklik yok`, async ({ page }) => {
			await page.goto(URL);
			await open(page, scenario, mode);
			await page.waitForTimeout(300); // doğrulama eşzamansız: geç çıkan hata da yakalansın
			await expect(page.getByTestId('dform-issues')).toHaveAttribute('data-ok', 'true');
			await expect(page.getByTestId('dform-changed')).toHaveAttribute('data-ok', 'true');
			await expect(page.locator('dialog[open] [aria-invalid="true"]')).toHaveCount(0);
		});
	}
}

test('gerekli şema: boş gönderince hata çıkar ve drawer açık kalır; isteğe bağlıda kaydedilir ve kapanır', async ({ page }) => {
	await page.goto(URL);
	await open(page, 'empty', 'required');
	await page.locator('dialog[open]').getByRole('button', { name: 'Kaydet' }).click();
	await expect(page.locator('dialog[open]').getByText('Bu alan gereklidir.').first()).toBeVisible();
	await expect(page.getByTestId('dform-issues')).toHaveAttribute('data-ok', 'skip');
	await expect(page).toHaveURL(/cmd=empty&id=required/);

	await page.goto(URL);
	await open(page, 'filled', 'optional');
	await page.locator('dialog[open]').getByRole('button', { name: 'Kaydet' }).click();
	await expect(page.getByTestId('dform-status')).toHaveCount(0);
	await expect(page).not.toHaveURL(/cmd=/);
});
