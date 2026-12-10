import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Çıkış düz form gönderimidir (remote form değil): tarayıcı tam sayfa yükler, önceki kullanıcının tarayıcı bellekteki
// sorguları (yetkiler, bildirimler…) silinir. İstemci içi geçişte yetkiler eski kullanıcıya göre kalıyordu.
// Oturum çerezini hooks.server yazar (oturum değişince set-cookie).
export const POST: RequestHandler = ({ locals }) => {
	locals.auth.clear();
	locals.user = null;
	redirect(303, '/login');
};
