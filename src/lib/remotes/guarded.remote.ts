import { getRequestEvent, query } from '$app/server';
import { redirect } from '@sveltejs/kit';

// Client side get user
export const getUser = query(() => {
	const { locals } = getRequestEvent();

	if (!locals.user?.id) {
		return null;
	}

	return locals.user;
});

// Server side remote function check authenticated
export const checkAuthenticated = query(() => {
	const { locals } = getRequestEvent();
	if (!locals.user) {
		// error(401, 'Unauthorized');
		throw redirect(307, '/login');
	}
});

// Giriş ve çıkış remote fonksiyon değil, klasik form (tam sayfa yüklemesi): routes/(auth)/login ve routes/(auth)/logout
