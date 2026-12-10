import * as v from 'valibot';

// Giriş formu (routes/(auth)/login/+page.server.ts): mesajlar çeviri anahtarı
export const loginSchema = v.object({
	email: v.pipe(v.string('invalid_data'), v.nonEmpty('email_required'), v.email('invalid_email')),
	password: v.pipe(v.string('invalid_data'), v.nonEmpty('password_required'))
});
export type LoginSchemaType = v.InferOutput<typeof loginSchema>;
