import { defineConfig, devices } from '@playwright/test';
import { loadEnv } from 'vite';

// Portlar .env.development'tan (PORT, PB_PORT); test dosyaları process.env üzerinden okur (tests/e2e/helpers/session.ts).
// Önceden ortamda verilen değer (ör. PB_PORT=8099 npm run test:e2e) dosyadakinden önce gelir.
const devEnv = loadEnv('development', process.cwd(), '');
process.env.PORT ??= devEnv.PORT || '5173';
process.env.PB_PORT ??= devEnv.PB_PORT || '8099';
const baseURL = `http://localhost:${process.env.PORT}`;

/**
 * Uçtan uca testler (tests/e2e). Çalıştırma: `npm run test:e2e`
 * - Geliştirme sunucusu açıksa (.env.development PORT, varsayılan 5173) onu kullanır, değilse `npm run dev` ile açar.
 * - PocketBase ayakta olmalı (`npm run pb`).
 * - "setup" projesi bir kez giriş yapar (login sayfasında demo bilgileri hazır gelir) ve oturumu kaydeder;
 *   diğer testler bu oturumla başlar.
 */
export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: false,
	retries: 0,
	reporter: [['list']],
	use: {
		baseURL,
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
			use: { ...devices['Desktop Chrome'], storageState: 'tests/e2e/.auth/user.json' },
			dependencies: ['setup']
		}
	]
});
