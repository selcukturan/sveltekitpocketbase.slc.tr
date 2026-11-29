import type { LayoutServerLoad } from './$types';
import { getAppSettings } from '#lib/server/settings.js';

export const ssr = false;
export const prerender = false;

// Uygulama ayarları her sayfada (page.data.settings; src/lib/app/settings.ts). Önbellekten okunur.
export const load: LayoutServerLoad = async ({ locals }) => {
	return { settings: await getAppSettings(locals.pb) };
};
