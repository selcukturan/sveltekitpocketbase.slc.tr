import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

// Giriş sayfası yalnızca tarayıcıda çizilir ((app) gibi): çıkıştan sonra tam yüklemede sunucu çizimiyle tarayıcı
// çizimi arasındaki parlama olmaz. Dil ve tema yine sunucuda <html>'e yazılır (hooks.server.ts), ilk boyama doğru.
export const ssr = false;

// Oturum varsa giriş sayfası yerine uygulama
export const load: LayoutServerLoad = async ({ locals }) => {
	if (locals.user?.id) {
		throw redirect(302, '/app');
	}
	return {};
};
