import { fail, redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { ClientResponseError } from 'pocketbase';
import { Collections } from '#lib/types/pocketbase-types.js';
import { loginSchema } from '#lib/app/schemas/login.js';
import type { Actions } from './$types';

// Giriş klasik form gönderimidir (remote form değil; bkz. belge "Gezinme kuralı"): başarıda 303 ile /app'e tam sayfa
// yüklenir, önceki kullanıcının tarayıcıdaki sorguları kalmaz. Hata: fail() ile sayfa yeniden çizilir (form.message:
// çeviri anahtarı, form.email: girilen e-posta; şifre geri verilmez). JS yüklenmeden de çalışır (sayfa SSR).
// Oturum çerezini hooks.server yazar (oturum değişince set-cookie).
export const actions: Actions = {
	default: async ({ request, locals }) => {
		const data = await request.formData();
		const email = String(data.get('email') ?? '').trim();
		const parsed = v.safeParse(loginSchema, { email, password: String(data.get('password') ?? '') });
		if (!parsed.success) return fail(400, { email, message: parsed.issues[0].message });

		try {
			await locals.pb.collection(Collections.SysUsers).authWithPassword(parsed.output.email, parsed.output.password);
		} catch (err) {
			// PocketBase hatalı e-posta/şifrede 400 döner; diğerleri (bağlantı vb.) beklenmedik hata
			const wrong = err instanceof ClientResponseError && err.status === 400;
			if (!wrong) console.error('Giriş hatası:', err);
			return fail(wrong ? 400 : 500, { email, message: wrong ? 'error_user_or_password_incorrect' : 'error_unexpected' });
		}

		redirect(303, '/app');
	}
};
