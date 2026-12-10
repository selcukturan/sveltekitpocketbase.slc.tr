import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { isUnderMaintenance } from '#lib/server/acl.js';

// Uygulama yalnızca tarayıcıda çizilir (remote fonksiyonlar, canlı sorgular, tarayıcı tercihleri). SSR yalnızca tanıtımda.
export const ssr = false;

// Bakım modunu kapatabilenler (ayarları güncelleme izni) uygulamayı kullanmaya devam eder; diğerleri bakım ekranını görür.
// Remote uçları da aynı denetimi yapar (requirePermission → 503).
// Çıkıştan sonra geri tuşu: sayfa önbelleğe alınmaz (hooks.server.ts no-store), bu denetim yeniden çalışır.
export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.user?.id) {
		redirect(302, '/login');
	}

	return { maintenance: await isUnderMaintenance() };
};
