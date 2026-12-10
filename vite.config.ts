import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
// import { svelteDevtools } from '@sveltejs/vite-devtools-svelte';
import { defineConfig, loadEnv } from 'vite';
import { pocketbaseTypegenPlugin } from './.slc-development/my-vite-plugin/index.ts';

export default defineConfig(({ mode }) => ({
	/* devtools: { apply: 'serve' }, */
	plugins: [
		tailwindcss(),
		/* svelteDevtools(), */
		sveltekit({
			adapter: adapter(),
			// Yeni sürüm denetimi: SvelteKit ayrıca her remote yanıtında, sekmeye dönülünce ve odaklanınca bakar; bu yoklama
			// sekme açık ama boşta kalırsa diye (bkz. routes/+layout.svelte: bildirim ve sonraki geçişte tam yükleme)
			version: { pollInterval: 5 * 60_000 },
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
