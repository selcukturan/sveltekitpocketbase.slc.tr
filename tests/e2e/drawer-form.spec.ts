import { test, expect, type Page } from '@playwright/test';

// Geliştirme → Bileşenler → Drawer Form: senaryo matrisi açılır, drawer'daki durum satırı görüleni beklenenle karşılaştırır.
// Kayıt forma record olarak verilir (Form: kaydın yeniden gelmesi): "veri" senaryolarında hata ve değişiklik beklenmez;
// "değer" senaryolarında değişiklik beklenir, gerekli şemada boşalan alanlar hata gösterir. Form hiçbir yere yazmaz.
const URL = '/app/developments/components/drawer-form';

async function open(page: Page, scenario: string, mode: string) {
	await page.locator(`button[data-scenario="${scenario}"][data-mode="${mode}"]`).click();
	await expect(page).toHaveURL(new RegExp(`cmd=${scenario}&id=${mode}`));
	await expect(page.getByTestId('dform-status')).toBeVisible();
	// Açılış animasyonu bitsin: kayarken tıklanan düğme imlecin altından kaçar (pointerdown ile click ayrı yerlere düşer)
	await page.locator('dialog[open]').evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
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

const SCENARIOS = ['empty', 'filled', 'load', 'replace', 'replace_empty', 'assign_fill', 'assign', 'assign_empty'];
for (const mode of ['optional', 'required']) {
	for (const scenario of SCENARIOS) {
		test(`${scenario} (${mode}): hata sayısı ve değişiklik durumu beklendiği gibi`, async ({ page }) => {
			await page.goto(`${URL}#cmd=${scenario}&id=${mode}`); // hash drawer'ı açar
			await expect(page.getByTestId('dform-status')).toBeVisible();
			// Değişen veri 1 sn sonra gelir; doğrulama eşzamansız, geç çıkan hata da yakalansın
			await expect(page.getByTestId('dform-phase')).not.toContainText('sonra değişecek', { timeout: 5000 });
			await page.waitForTimeout(400);
			await expect(page.getByTestId('dform-issues')).toHaveAttribute('data-ok', 'true');
			await expect(page.getByTestId('dform-changed')).toHaveAttribute('data-ok', 'true');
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

test('bekleyen kayıt: yazılan silinmez; Sıfırla yeni kaydı uygular ve girdileri bir kez yeniden kurar', async ({ page }) => {
	await page.goto(URL);
	await open(page, 'filled', 'optional');
	const drawer = page.locator('dialog[open]');
	const text = drawer.getByLabel('Metin', { exact: true });
	const before = await text.inputValue();
	await text.fill('yazılan');
	await drawer.getByRole('button', { name: 'Veri B', exact: true }).click();
	await expect(page.getByTestId('dform-phase')).toContainText('Bekleyen kayıt var');
	await expect(text).toHaveValue('yazılan');

	// Yeniden kurulma sayısı: forma eklenen metin girdileri
	const name = await text.getAttribute('name');
	await drawer.locator('form').evaluate((form, name) => {
		const w = window as unknown as { rebuilds: number };
		w.rebuilds = 0;
		new MutationObserver((list) => {
			for (const node of list.flatMap((m) => [...m.addedNodes])) {
				if (!(node instanceof Element)) continue;
				if ([node, ...node.querySelectorAll('input')].some((el) => el.getAttribute('name') === name)) w.rebuilds++;
			}
		}).observe(form, { childList: true, subtree: true });
	}, name);
	await drawer.getByRole('button', { name: 'Sıfırla' }).click();
	await expect(page.getByTestId('dform-phase')).not.toContainText('Bekleyen kayıt var');
	await expect(text).not.toHaveValue('yazılan');
	await expect(text).not.toHaveValue(before);
	await expect(page.getByTestId('dform-changed')).toContainText('Hayır');
	await page.waitForTimeout(300);
	expect(await page.evaluate(() => (window as unknown as { rebuilds: number }).rebuilds)).toBe(1);
});
