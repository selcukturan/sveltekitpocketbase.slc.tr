import { fail, redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { ClientResponseError } from 'pocketbase';
import { Collections } from '#lib/types/pocketbase-types.js';
import { loginSchema } from '#lib/app/schemas/login.js';
import type { Actions } from './$types';

// Giriş form action'ı (remote fonksiyon değil; bkz. belge "Gezinme kuralı"). Sayfa enhance ile gönderir: başarıda
// 303 /app → sayfa tam yükleme yapar (önceki kullanıcının tarayıcıdaki sorguları kalmaz). Hata: fail() ile
// form.message (çeviri anahtarı); alanlar yazılanı korur. Oturum çerezini hooks.server yazar (oturum değişince set-cookie).
export const actions: Actions = {
	default: async ({ request, locals }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '').trim();
		const parsed = v.safeParse(loginSchema, { email, password: String(data.get('password') ?? '') });
		if (!parsed.success) return fail(400, { message: parsed.issues[0].message });

		try {
			await locals.pb.collection(Collections.SysUsers).authWithPassword(parsed.output.email, parsed.output.password);
		} catch (err) {
			// PocketBase hatalı e-posta/şifrede 400, istek sınırı aşılınca (Settings → Rate limiting) 429 döner;
			// diğerleri (bağlantı vb.) beklenmedik hata
			const status = err instanceof ClientResponseError ? err.status : 0;
			if (status === 400) return fail(400, { message: 'error_user_or_password_incorrect' });
			if (status === 429) return fail(429, { message: 'error_too_many_attempts' });
			console.error('Giriş hatası:', err);
			return fail(500, { message: 'error_unexpected' });
		}

		redirect(303, '/app');
	}
};
