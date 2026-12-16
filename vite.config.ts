import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import { defineConfig, loadEnv } from 'vite';
import { pocketbaseTypegenPlugin } from './.slc-development/my-vite-plugin/index.ts';

export default defineConfig(({ mode }) => ({
	// Geliştirici araçları (Vite DevTools ve içinde Svelte tools): yalnızca npm run dev'de, sayfanın sol altındaki düğme
	devtools: { apply: 'serve' },
	plugins: [
		tailwindcss(),
		svelteDevtools(),
		sveltekit({
			adapter: adapter(),
			// Yeni sürüm denetimi: SvelteKit ayrıca her remote yanıtında, sekmeye dönülünce ve odaklanınca bakar; bu yoklama
			// sekme açık ama boşta kalırsa diye (bkz. routes/+layout.svelte: bildirim ve sonraki geçişte tam yükleme)
			version: { pollInterval: 5 * 60_000 },
			// İçerik güvenlik politikası (CSP): her şey kendi adresimizden; tarayıcı PocketBase'e hiç bağlanmaz (istekler SvelteKit
			// sunucusundan geçer). SvelteKit kendi satır içi betiklerine her istekte değişen nonce ekler; app.html'deki tema betiği
			// %sveltekit.nonce% ile alır. Stil: Svelte geçişleri ve style: yönergeleri satır içi stil yazar ('unsafe-inline').
			// Yalnızca geliştirmede: Vite'ın sıcak yenilemesi (HMR) WebSocket kullanır (ws:), Vite DevTools düğmesinin simgeleri
			// api.iconify.design'dan gelir. Diğer başlıklar: hooks.server.ts.
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self', 'data:'],
					'connect-src': mode === 'development' ? ['self', 'ws:', 'https://api.iconify.design'] : ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			},
			experimental: {
				remoteFunctions: true
			},
			compilerOptions: {
				experimental: {
					async: true
				}
			}
		}),
		pocketbaseTypegenPlugin()
	],
	server: {
		// Geliştirme portu .env.development PORT'tan (aynı makinede birden çok proje: her birinin kendi portu).
		// strictPort: port doluysa başka porta kaymaz; ORIGIN ve testler bu porta göre.
		port: Number(loadEnv(mode, process.cwd(), '').PORT) || 5173,
		strictPort: true,
		watch: {
			ignored: ['**/.slc-development/**', '**/.slc-local/**', '**/.slc-production/pocketbase/pb_data/**']
		}
	}
}));
