import { test as setup, expect } from '@playwright/test';
import { setPreference } from './helpers/session';
import { superuserLogin, api } from './helpers/pb-admin';
import { randomDemoRecord } from '../../src/lib/app/demo-data.ts';

// Tablo testleri (sayfalama, kaydırma, Ctrl+End, aralık…) büyük bir listeye dayanır. Temiz kurulumda demo_crud'da tek
// kayıt vardır: az kayıt varsa 10.000 rastgele kayıt eklenir (uygulamadaki "10.000 kayıt ekle" ile aynı üreteç).
// Bir kez çalışır; sonraki koşularda veri zaten vardır. Testler bu kayıtları silmez.
const MIN_RECORDS = 1000;
const SEED_COUNT = 10_000;
const BATCH_SIZE = 50; // PocketBase Batch API maxRequests (migration 1757107393_initial_settings)

setup('demo verisi', async () => {
	setup.setTimeout(600_000);
	await superuserLogin();
	const { totalItems } = await api('collections/demo_crud/records?perPage=1&fields=id');
	if (totalItems >= MIN_RECORDS) return;
	const ids = async (collection: string) => ((await api(`collections/${collection}/records?perPage=500&fields=id`)).items as { id: string }[]).map((r) => r.id);
	const [single, multiple] = await Promise.all([ids('demo_relation_input_single'), ids('demo_relation_input_multiple')]);
	for (let i = 0; i < SEED_COUNT; i += BATCH_SIZE) {
		const requests = Array.from({ length: BATCH_SIZE }, (_, j) => ({
			method: 'POST',
			url: '/api/collections/demo_crud/records',
			body: randomDemoRecord(i + j + 1, single, multiple)
		}));
		await api('batch', { method: 'POST', body: JSON.stringify({ requests }) });
	}
});

// Login sayfasında demo kullanıcı bilgileri hazır gelir; yalnızca "Giriş"e tıklanır ve oturum kaydedilir.
setup('giriş yap', async ({ page }) => {
	// Testler Türkçe arayüzle yazıldı: dil tercihi 'tr' (çerez) kaydedilir (uygulamanın varsayılanı 'en')
	await setPreference(page.context(), 'slc_lang', 'tr');
	await page.goto('/login');
	await page.getByRole('button', { name: 'Giriş' }).click();
	await expect(page).not.toHaveURL(/\/login/);
	await page.context().storageState({ path: 'tests/e2e/.auth/user.json' });
});
