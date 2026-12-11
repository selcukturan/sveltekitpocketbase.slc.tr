import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

// Portlar ve oturum çerezinin adı .env.development'tan (PORT, PB_PORT, SESSION_COOKIE); test dosyaları process.env üzerinden okur (tests/e2e/helpers/session.ts).
// Önceden ortamda verilen değer (ör. PB_PORT=8099 npm run test:e2e) dosyadakinden önce gelir.
const devEnv = loadEnv('development', process.cwd(), '');
process.env.PORT ??= devEnv.PORT || '5173';
process.env.PB_PORT ??= devEnv.PB_PORT || '8099';
process.env.SESSION_COOKIE ??= devEnv.SESSION_COOKIE || 'slc_sess'; // oturum çerezinin adı (src/env.ts)
const baseURL = `http://localhost:${process.env.PORT}`;
const GLOBAL = /app-settings\.spec\.ts/;

/**
 * Uçtan uca testler (tests/e2e). Çalıştırma: `npm run test:e2e`
 * - Geliştirme sunucusu açıksa (.env.development PORT, varsayılan 5173) onu kullanır, değilse `npm run dev` ile açar.
 * - PocketBase ayakta olmalı (`npm run pb`).
 * - "setup" projesi bir kez giriş yapar (login sayfasında demo bilgileri hazır gelir) ve oturumu kaydeder;
 *   diğer testler bu oturumla başlar.
 * - "global" projesi uygulamanın genelini etkileyen testleri (uygulama ayarları: bakım modu, varsayılan dil ve tema) diğer
 *   testler bittikten sonra tek başına çalıştırır: bakım açıkken demo oturumu (ayarları güncelleyemez) bakım ekranına düşer.
 *   Yalnızca bu dosyayı koşmak için: `npx playwright test app-settings --no-deps` (önce bir kez setup koşmuş olmalı).
 */
export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: false,
	retries: 0,
	reporter: [['list']],
	// Tam koşuda paralel testler tek dev sunucusuna, tek PocketBase'e ve büyük tabloya (demo_crud) yüklenir; ilk yükleme ara
	// sıra varsayılan 5 sn'yi aşıyordu. Geçen testleri yavaşlatmaz (koşul sağlanınca hemen ilerler); kısa süreler açıkça verilir.
	expect: { timeout: 10_000 },
	use: {
		baseURL,
		// Sayı ve tarih alanları (virgüllü ondalık, gün.ay.yıl) tarayıcının dilini sistemden alır; testler Türkçe varsayar.
		// Sistem dili İngilizce olan makinede (ör. GitHub Actions) de aynı davransın diye Chromium Türkçe başlatılır.
		launchOptions: { env: { ...process.env, LANG: 'tr_TR.UTF-8', LC_ALL: 'tr_TR.UTF-8', LANGUAGE: 'tr' } },
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure'
	},
	webServer: {
		command: 'npm run dev',
		url: baseURL,
		reuseExistingServer: true,
		timeout: 120_000
	},
	projects: [
		{ name: 'setup', testMatch: /auth\.setup\.ts/ },
		{
			name: 'chromium',
			testIgnore: GLOBAL,
			use: { ...devices['Desktop Chrome'], storageState: 'tests/e2e/.auth/user.json' },
			dependencies: ['setup']
		},
		{
			name: 'global',
			testMatch: GLOBAL,
			use: { ...devices['Desktop Chrome'], storageState: 'tests/e2e/.auth/user.json' },
			dependencies: ['chromium']
		}
	]
});
