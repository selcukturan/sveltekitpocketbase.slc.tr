import { test, expect } from '@playwright/test';
import { superuserLogin, createUser, remove, roleOf, PASSWORD } from './helpers/pb-admin';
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

test('üst çubukta dil düğmesi: adı bulunulan dil, ipucu (bulunulan dilde) geçilecek dil; tıklayınca dil değişir', async ({ page }) => {
	await page.goto('/app');
	const banner = page.getByRole('banner');
	const language = banner.getByRole('button', { name: 'Dil: Türkçe' });
	// İpucu bulunulan dilde: Türkçedeyken "İngilizceye geç", İngilizcedeyken "Switch to Turkish"
	await expectTooltip(page, language, 'İngilizceye geç');
	await language.click();
	await expect(banner.getByRole('button', { name: 'Language: English' })).toBeVisible();
	await expectTooltip(page, banner.getByRole('button', { name: 'Language: English' }), 'Switch to Turkish');
	await expect(banner.getByRole('button', { name: 'Search' })).toBeVisible();
	// <html lang> seçili dili gösterir; yenilemede tarayıcıdaki tercih sunucunun varsayılanını (tr) ezer
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await page.reload();
	await expect(banner.getByRole('button', { name: 'Language: English' })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await banner.getByRole('button', { name: 'Language: English' }).click(); // geri al
	await expect(banner.getByRole('button', { name: 'Dil: Türkçe' })).toBeVisible();
	await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
});

test('bildirim paneli: telefonda ekranda ortalı ve ekrana sığar, masaüstünde zilin sağ kenarına hizalı', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 700 });
	await page.goto('/app');
	const bell = page
		.getByRole('banner')
		.getByRole('button', { name: /Bildirimler/ })
		.first();
	await bell.click();
	const panel = page.locator('.popover:popover-open').filter({ has: page.getByRole('button', { name: 'Yeniden bağlan' }) });
	await expect(panel).toBeVisible();
	let box = (await panel.boundingBox())!;
	expect(box.x).toBeGreaterThanOrEqual(0);
	expect(box.x + box.width).toBeLessThanOrEqual(360);
	expect(Math.abs(box.x + box.width / 2 - 180)).toBeLessThanOrEqual(12); // ortada
	await page.keyboard.press('Escape');

	await page.setViewportSize({ width: 1280, height: 800 });
	const bellBox = (await bell.boundingBox())!;
	await bell.click();
	await expect(panel).toBeVisible();
	box = (await panel.boundingBox())!;
	expect(Math.abs(box.x + box.width - (bellBox.x + bellBox.width))).toBeLessThanOrEqual(8); // sağ kenarlar hizalı
});

test('menüdeki "Ayarlar" sayfayı yenilemeden açar (istemci yönlendirmesi; Toggler bağlantı tıklamasını durdurmaz)', async ({ page }) => {
	await page.goto('/app/data-table');
	await expect(page.getByRole('banner')).toBeVisible();
	const documents: string[] = [];
	page.on('request', (r) => {
		if (r.resourceType() === 'document') documents.push(r.url());
	});
	await page.getByRole('button', { name: 'Kullanıcı menüsü' }).click();
	await page.getByRole('menuitem', { name: 'Ayarlar' }).click();
	await expect(page).toHaveURL(/\/app\/settings$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ayarlar');
	await expect(page.getByRole('menu')).toBeHidden();
	expect(documents).toEqual([]);
});

test('çıkış tam sayfa yüklemesidir: demo → developer geçişinde yetkiler yenilenir (önceki kullanıcının yetkileri bellekte kalmaz)', async ({ page }) => {
	await superuserLogin();
	const email = `e2e-dev-${Date.now().toString(36)}@slc.tr`;
	const id = await createUser(email, 'E2E Dev', await roleOf('developer'));
	try {
		const firstRow = page.getByRole('row').nth(1);
		await page.goto('/app/settings/acl/actions');
		await expect(firstRow).toBeVisible();
		await expect(firstRow.getByRole('button')).toHaveCount(0); // demo: satır işlemi yok

		await page.getByRole('button', { name: 'Kullanıcı menüsü' }).click();
		await page.getByRole('menuitem', { name: 'Çıkış Yap' }).click();
		await expect(page).toHaveURL(/\/login$/);
		await page.waitForLoadState('networkidle'); // giriş sayfası SSR: düğme hidrasyondan sonra çalışır
		await page.getByLabel('E-posta').fill(email);
		await page.getByLabel('Şifre').fill(PASSWORD);
		await page.getByRole('button', { name: 'Giriş' }).click();
		await expect(page).toHaveURL(/\/app$/);

		// İstemci içi geçiş (tam yükleme yok): yetkiler yine de developer'ınki
		await page.getByRole('navigation', { name: 'Modüller' }).getByRole('link', { name: 'Ayarlar' }).click();
		await page.getByRole('navigation', { name: 'Ayarlar' }).getByRole('link', { name: 'İşlemler' }).click();
		await expect(page).toHaveURL(/\/app\/settings\/acl\/actions$/);
		await expect(firstRow.getByRole('button').first()).toBeVisible();
	} finally {
		await remove('sys_users', id);
	}
});

test("çıkıştan sonra geri tuşu uygulamayı göstermez: (app) no-store, bfcache'ten dönen sayfa yeniden yüklenir", async ({ page, request }) => {
	expect((await request.get('/app/settings')).headers()['cache-control']).toBe('no-store'); // bfcache'e alınmaz
	expect((await request.get('/')).headers()['cache-control']).toBe('no-store'); // (site) de oturuma bağlı
	expect((await request.get('/app-logo')).headers()['cache-control']).not.toBe('no-store'); // (public) önbelleklenir
	expect((await request.get('/olmayan-adres')).headers()['cache-control']).toBe('no-store'); // bulunamayan adres de

	await page.goto('/app/settings');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ayarlar');
	// Tarayıcı no-store'u yok sayıp sayfayı önbellekten getirirse (pageshow persisted): sayfa baştan yüklenir
	const reload = page.waitForRequest((r) => r.resourceType() === 'document' && r.url().endsWith('/app/settings'));
	await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
	await reload;
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ayarlar');

	await page.getByRole('button', { name: 'Kullanıcı menüsü' }).click();
	await page.getByRole('menuitem', { name: 'Çıkış Yap' }).click();
	await expect(page).toHaveURL(/\/login$/);
	await page.goBack();
	await expect(page).toHaveURL(/\/login$/); // oturum yok: hooks.server.ts uygulama sayfasını sunucuda girişe yönlendirir (302)
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Merhaba, Hoş Geldiniz');
});

test('girişten sonra geri tuşu giriş sayfasını göstermez: hooks.server.ts oturumlu giriş isteğini sunucuda uygulamaya yönlendirir (302)', async ({ page }) => {
	await page.goto('/app/settings');
	await page.getByRole('button', { name: 'Kullanıcı menüsü' }).click();
	await page.getByRole('menuitem', { name: 'Çıkış Yap' }).click();
	await expect(page).toHaveURL(/\/login$/);
	await page.getByRole('button', { name: 'Giriş' }).click();
	await expect(page).toHaveURL(/\/app$/);

	// Giriş sayfası (ssr=false) boş kabuk olarak bile gelmez: sayfa isteği sunucuda yönlendirilir
	const loginDoc = page.waitForResponse((r) => r.request().resourceType() === 'document' && r.url().endsWith('/login'));
	await page.goBack();
	expect((await loginDoc).status()).toBe(302);
	await expect(page).toHaveURL(/\/app$/);
	await expect(page.getByRole('button', { name: 'Giriş' })).toHaveCount(0);
});

test('çıkıştan sonra geri ve ileri: tanıtım sayfası oturumsuz çizilir (no-store), uygulama sayfaları girişe döner', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Uygulamaya git' }).first()).toBeVisible();
	await page.goto('/app/settings');
	await page.getByRole('button', { name: 'Kullanıcı menüsü' }).click();
	await page.getByRole('menuitem', { name: 'Çıkış Yap' }).click();
	await expect(page).toHaveURL(/\/login$/);

	await page.goBack(); // /app/settings → girişe
	await expect(page).toHaveURL(/\/login$/);
	await page.goBack(); // tanıtım sayfası önbellekten değil sunucudan: "Uygulamaya git" yerine "Demoyu dene"
	await expect(page).toHaveURL(/\/$/);
	await expect(page.getByRole('link', { name: 'Demoyu dene' }).first()).toBeVisible();
	await expect(page.getByRole('link', { name: 'Uygulamaya git' })).toHaveCount(0);

	await page.goForward(); // uygulama sayfasının kaydı: yine giriş
	await expect(page).toHaveURL(/\/login$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Merhaba, Hoş Geldiniz');
	await page.goForward();
	await expect(page).toHaveURL(/\/login$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Merhaba, Hoş Geldiniz');
});
