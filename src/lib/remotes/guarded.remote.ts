import { getRequestEvent, query, form, requested } from '$app/server';
import { error, redirect } from '@sveltejs/kit';
import { mapUnknownToError, throwError } from '#lib/server/error.js';
import { Collections } from '#lib/types/pocketbase-types.js';
import { ResultAsync } from 'neverthrow';
import { ClientResponseError } from 'pocketbase';
import { loginSchema } from '#lib/app/schemas/login.js';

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

export const logout = form(async () => {
	const { locals } = getRequestEvent();

	locals.auth.clear();
	locals.user = null;

	await requested(getUser, 1).refreshAll();

	throw redirect(307, '/login');
	// return { success: true };
});

export const login = form(loginSchema, async ({ email, _password }) => {
	const { locals } = getRequestEvent();

	const loginResult = await ResultAsync.fromPromise(locals.pb.collection(Collections.SysUsers).authWithPassword(email, _password), mapUnknownToError);

	if (loginResult.isErr()) {
		const err = loginResult.error;
		// PocketBase hatalı e-posta/şifrede 400 döner: kullanıcı hatasıdır, 500 değil. Diğerleri (bağlantı vb.) throwError'a.
		if (err instanceof ClientResponseError && err.status === 400) {
			error(400, 'error_user_or_password_incorrect', { type: 'pb', errorId: 'login-error' });
		}
		throwError(err);
	}

	locals.user = structuredClone(locals.auth.record);

	await requested(getUser, 1).refreshAll();

	throw redirect(307, '/app');
	// return { success: true };
});
