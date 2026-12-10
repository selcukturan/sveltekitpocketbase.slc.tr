import type { LayoutServerLoad } from './$types';
import { getAppSettings } from '#lib/server/settings.js';

// SSR yalnızca tanıtım sayfasında açık (ilk boyama, arama motorları); giriş ve uygulama tarayıcıda çizilir (ssr = false:
// (auth)/+layout.server.ts, (app)/+layout.server.ts). Dil ve tema her sayfada sunucuda <html>'e yazılır (hooks.server.ts).
export const prerender = false;

// Uygulama ayarları her sayfada (page.data.settings; src/lib/app/settings.ts). Önbellekten okunur.
// lang: geçerli dil (çerezdeki tercih ya da varsayılan; hooks.server.ts); sunucuda çizim bu dille yapılır (localization).
export const load: LayoutServerLoad = async ({ locals }) => {
	return { settings: await getAppSettings(locals.pb), lang: locals.lang };
};
