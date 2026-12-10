import { getRequestEvent, query } from '$app/server';

// Client side get user
export const getUser = query(() => {
	const { locals } = getRequestEvent();

	if (!locals.user?.id) {
		return null;
	}

	return locals.user;
});

// Remote fonksiyonlarda oturum denetimi: server/acl.ts → requireUser (yalnızca oturum), requirePermission (oturum, bakım, yetki)

// Giriş ve çıkış remote fonksiyon değil, klasik form (tam sayfa yüklemesi): routes/(auth)/login ve routes/(auth)/logout
