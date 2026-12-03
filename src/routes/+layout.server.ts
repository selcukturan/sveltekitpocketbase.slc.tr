import type { LayoutServerLoad } from './$types';
import { getAppSettings } from '#lib/server/settings.js';

// SSR tanıtım ve giriş sayfalarında açık (ilk boyama, arama motorları); uygulamada (app) kapalı: (app)/+layout.server.ts
export const prerender = false;

// Uygulama ayarları her sayfada (page.data.settings; src/lib/app/settings.ts). Önbellekten okunur.
// lang: geçerli dil (çerezdeki tercih ya da varsayılan; hooks.server.ts); sunucuda çizim bu dille yapılır (localization).
export const load: LayoutServerLoad = async ({ locals }) => {
	return { settings: await getAppSettings(locals.pb), lang: locals.lang };
};
