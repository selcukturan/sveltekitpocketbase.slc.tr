/// <reference types="node" /> // Buffer (setInputFiles)
import { type Page } from '@playwright/test';
import { test, expect } from './helpers/admin-test';
import { superuserLogin, api, createUser, remove, roleOf, loginAs, PB, PASSWORD } from './helpers/pb-admin';
import { toast } from './helpers/toast';
import { NO_SESSION } from './helpers/session';
import { tr } from '../../src/lib/app/localization/translations/tr';

// Uygulama ayarları (sys_settings; src/lib/server/settings.ts) uygulamaya yansır: ad üst çubukta, varsayılan tema
// tercihi olmayan tarayıcıda, bakım modu yetkisi olmayan kullanıcıda. Ayarlar arayüzden değiştirilir (sunucudaki
// önbellek ancak kaydetmeyle boşalır) ve test sonunda eski değerlerine döner. Güncelleme admin ve üstünde (demo değil):
// sayfa geçici admin kullanıcısıyla açılır (helpers/admin-test).
const URL = '/app/settings/system/application';

test.describe.configure({ mode: 'serial' }); // aynı tek kaydı değiştirirler
// Kayıtlar arasında sunucu önbelleği ve arayüz tazelemesi beklenir (bildirim toast'ları artık sağ üstte, "Güncelle"yi örtmez)
test.setTimeout(90_000);

// Güvence: test yarıda kesilse (zaman aşımı) bile ayarlar başlangıç değerlerine döner. API ile yazılır; sunucudaki
// önbellek en geç 60 sn'de tazelenir.
const SETTINGS = 'collections/sys_settings/records/appsettings0001';
const FIELDS = ['application_name', 'logo', 'default_language', 'default_theme', 'maintenance_mode', 'maintenance_message'] as const;
let original: Record<string, unknown> = {};
test.beforeAll(async () => {
	await superuserLogin();
	const record = await api(SETTINGS);
	original = Object.fromEntries(FIELDS.map((f) => [f, record[f]]));
});
test.afterAll(async () => {
	const record = await api(SETTINGS);
	const changed = FIELDS.filter((f) => JSON.stringify(record[f]) !== JSON.stringify(original[f]));
	if (changed.length) await api(SETTINGS, { method: 'PATCH', body: JSON.stringify(Object.fromEntries(changed.map((f) => [f, original[f] || null]))) });
});

async function saveSettings(page: Page, change: (page: Page) => Promise<void>) {
	await page.goto(URL);
	await expect(page.getByLabel('Uygulama adı')).toBeVisible();
	await change(page);
	await page.getByRole('button', { name: 'Güncelle' }).click();
	await expect(toast(page, 'Başarıyla kaydedildi!').last()).toBeVisible();
}

const pickTheme = (label: string) => async (page: Page) => {
	await page.getByRole('combobox', { name: 'Varsayılan tema' }).click();
	await page.getByRole('option', { name: label }).click();
};

const setMaintenance =
	(on: boolean, message = '') =>
	async (page: Page) => {
		const toggle = page.getByLabel('Bakım modu');
		if ((await toggle.getAttribute('aria-checked')) !== String(on)) await toggle.click();
		await page.getByLabel('Bakım mesajı').fill(message);
	};

test('ad üst çubukta ve sekme başlığında görünür; boşsa varsayılan ad', async ({ page }) => {
	await page.goto(URL);
	const original = await page.getByLabel('Uygulama adı').inputValue();
	const name = `e2e-ad-${Date.now().toString(36)}`;
	try {
		await saveSettings(page, (p) => p.getByLabel('Uygulama adı').fill(name));
		await expect(page.getByRole('banner')).toContainText(name);
		await expect(page).toHaveTitle(new RegExp(`${name}$`));
		await saveSettings(page, (p) => p.getByLabel('Uygulama adı').fill(''));
		await expect(page.getByRole('banner')).toContainText(tr.app_name);
	} finally {
		// Başlangıçta ad boşsa zaten boş kaydedildi: değişmeyen formda "Güncelle" tıklanmaz, geri yazmaya gerek yok
		await page.goto(URL);
		if ((await page.getByLabel('Uygulama adı').inputValue()) !== original) {
			await saveSettings(page, (p) => p.getByLabel('Uygulama adı').fill(original));
		}
	}
});

test('varsayılan tema, tarayıcıda tercih yokken uygulanır', async ({ page, browser }) => {
	try {
		await saveSettings(page, pickTheme('Koyu'));
		const fresh = await browser.newContext({ storageState: NO_SESSION });
		const other = await fresh.newPage();
		await other.goto('/login');
		await expect(other.locator('html')).toHaveClass(/dark/);
		await fresh.close();
	} finally {
		await saveSettings(page, pickTheme('Sistem (işletim sistemine göre)'));
	}
});

const TITLE_TR = 'Bir sonraki web uygulamanız için sağlam bir başlangıç'; // ana sayfa (/) başlığı

const pickLanguage = (label: string) => async (page: Page) => {
	await page.getByRole('combobox', { name: 'Varsayılan dil' }).click();
	await page.getByRole('option', { name: label }).click();
};

test('varsayılan dil: sunucu (SSR) o dilde çizer; tercihi olmayan tarayıcıda ilk çizimden itibaren aynı dil', async ({ page, browser }) => {
	try {
		await saveSettings(page, pickLanguage('Türkçe'));
		// Oturumsuz, dil tercihi olmayan tarayıcı
		const fresh = await browser.newContext({ storageState: { cookies: [], origins: [] } });

		// Sunucunun HTML'i: <html lang> ve metinler aynı dilde (önceden metinler her zaman İngilizceydi).
		// SSR açık olan ana sayfa (/) ile; giriş sayfası ssr = false, sunucu yalnızca kabuk gönderir (lang yine doğru).
		const html = await (await fresh.request.get('/')).text();
		expect(html).toContain('<html lang="tr"');
		expect(html).toContain(TITLE_TR);
		expect(await (await fresh.request.get('/login')).text()).toContain('<html lang="tr"');

		// Tarayıcıda: sunucudan gelen ilk metin ve hidrasyon sonrası aynı (dil sıçraması yok)
		const other = await fresh.newPage();
		const firstHeadings: string[] = [];
		await other.exposeFunction('reportHeading', (text: string) => firstHeadings.push(text));
		await other.addInitScript(() =>
			document.addEventListener('DOMContentLoaded', () =>
				(window as unknown as { reportHeading: (text: string) => void }).reportHeading(document.querySelector('h1')?.textContent ?? '')
			)
		);
		await other.goto('/');
		await expect(other.getByRole('heading', { level: 1 })).toHaveText(TITLE_TR);
		expect(firstHeadings).toEqual([TITLE_TR]);
		await fresh.close();
	} finally {
		await saveSettings(page, pickLanguage('English'));
	}
});

test('bakım modu: ayarları güncelleyemeyen kullanıcı bakım ekranını görür; güncelleyebilen uygulamayı kullanır', async ({ page, browser }) => {
	const email = `e2e-bakim-${Date.now()}@slc.tr`;
	const userId = await createUser(email, 'E2E Bakım', await roleOf('user')); // user rolü ayarları güncelleyemez
	try {
		// Remote ucu doğrudan çağrılınca da bakım geçerli: Basit CRUD listesinin adresi (admin oturumunda yakalanır)
		const listRequest = page.waitForRequest(/\/_app\/remote\/[^?]*getList/);
		await page.goto('/app/data-table/crud/simple');
		const listUrl = (await listRequest).url();

		await saveSettings(page, setMaintenance(true, 'e2e bakım mesajı'));
		await page.goto('/app');
		await expect(page.getByRole('banner')).toBeVisible(); // admin güncelleyebilir: uygulama açık
		expect(((await (await page.request.get(listUrl)).json()) as { type: string }).type).toBe('result');

		const other = await loginAs(browser, email);
		await expect(other.getByRole('heading', { name: 'Bakımdayız' })).toBeVisible();
		await expect(other.getByText('e2e bakım mesajı')).toBeVisible();
		await expect(other.getByRole('banner')).toHaveCount(0);
		const blocked = (await (await other.request.get(listUrl)).json()) as { type: string; error?: { status: number; message: string } };
		expect(blocked.type).toBe('error');
		expect(blocked.error).toMatchObject({ status: 503, message: 'error_maintenance' });
		await other.getByRole('button', { name: 'Çıkış Yap' }).click();
		await expect(other).toHaveURL(/\/login$/);
		await other.context().close();
	} finally {
		await saveSettings(page, setMaintenance(false));
		await remove('sys_users', userId); // kişisel izinleri cascade ile silinir
	}
});

// 1×1 saydam PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');

test('logo: yüklenince rayda ve girişte ayarlardaki logo (/app-logo); kaldırılınca varsayılan', async ({ page }) => {
	const logo = page.locator('img[src^="/app-logo"], img[src^="/images/logo/"]').first(); // raydaki logo
	try {
		await saveSettings(page, (p) => p.locator('input[type=file]').setInputFiles({ name: 'e2e-logo.png', mimeType: 'image/png', buffer: PNG }));
		await expect(logo).toHaveAttribute('src', /^\/app-logo\?v=/);
		const response = await page.request.get((await logo.getAttribute('src'))!);
		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toBe('image/png');
		expect(response.headers()['content-security-policy']).toContain('sandbox');
	} finally {
		await saveSettings(page, (p) => p.getByRole('button', { name: /dosyasını kaldır/ }).click());
	}
	await expect(logo).toHaveAttribute('src', '/images/logo/logo_512.png');
});

// Form durumu: sayfada açık kalan form (drawer yok). createFormSave + Form'un markClean'i (form.result) birlikte: kayıttan
// sonra form "değişiklik yok" durumuna döner.
const nameInput = (page: Page) => page.getByLabel('Uygulama adı');
const updateButton = (page: Page) => page.getByRole('button', { name: 'Güncelle' });
const resetButton = (page: Page) => page.getByRole('button', { name: 'Sıfırla' });

async function save(page: Page, value: string) {
	await nameInput(page).fill(value);
	await expect(updateButton(page)).toBeEnabled();
	await updateButton(page).click();
	await expect(toast(page, 'Başarıyla kaydedildi!').last()).toBeVisible();
}

test('ayarlar: değişince düğmeler açılır, Sıfırla geri alır; kayıttan sonra form temiz, yenilemede değer kalıcı', async ({ page }) => {
	await page.goto(URL);
	await expect(nameInput(page)).toBeVisible();
	const original = await nameInput(page).inputValue();

	// Başlangıç: değişiklik yok
	await expect(updateButton(page)).toBeDisabled();
	await expect(resetButton(page)).toBeDisabled();

	// Sıfırla: ilk değere döner
	await nameInput(page).fill(`${original} x`);
	await expect(resetButton(page)).toBeEnabled();
	await resetButton(page).click();
	await expect(nameInput(page)).toHaveValue(original);
	await expect(updateButton(page)).toBeDisabled();

	const changed = `seed-e2e-${Date.now().toString(36)}`;
	try {
		await save(page, changed);
		// markClean: form açık kalır, kaydedilen değer yeni ilk değerdir
		await expect(nameInput(page)).toHaveValue(changed);
		await expect(updateButton(page)).toBeDisabled();
		await expect(resetButton(page)).toBeDisabled();

		// Kalıcı ve yenilemede değişiklik uyarısı yok
		await page.reload();
		await expect(nameInput(page)).toHaveValue(changed);
		await expect(updateButton(page)).toBeDisabled();
	} finally {
		if ((await nameInput(page).inputValue()) !== original) await save(page, original);
	}
	await expect(nameInput(page)).toHaveValue(original);
});

test('PocketBase kuralı (sunucuyu atlayarak): ayarları yalnızca admin ve üstü günceller', async () => {
	const patchAs = async (type: string) => {
		const email = `e2e-ayar-${type}-${Date.now()}@test.slc`;
		const id = await createUser(email, `E2E ayar ${type}`, await roleOf(type));
		try {
			const login = await fetch(`${PB}/api/collections/sys_users/auth-with-password`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ identity: email, password: PASSWORD })
			});
			const { token } = (await login.json()) as { token: string };
			return await fetch(`${PB}/api/${SETTINGS}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json', Authorization: token },
				body: JSON.stringify({ maintenance_mode: false })
			});
		} finally {
			await remove('sys_users', id);
		}
	};
	for (const type of ['demo', 'user', 'superuser']) expect((await patchAs(type)).ok, type).toBe(false);
	expect((await patchAs('admin')).ok).toBe(true);
});
