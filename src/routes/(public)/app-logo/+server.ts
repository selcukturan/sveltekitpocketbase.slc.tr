import type { RequestHandler } from './$types';
import { fetchLogo } from '#lib/server/settings.js';

// Uygulama logosu (ayarlardan): PocketBase'deki dosya tarayıcıya buradan verilir (PocketBase adresi dışarı açılmaz).
// Adres ?v=<updated> ile değişir; bu yüzden uzun süre önbelleğe alınabilir.
export const GET: RequestHandler = async ({ locals }) => {
	const file = await fetchLogo(locals.pb);
	if (!file?.ok) return new Response(null, { status: 404 });
	return new Response(file.body, {
		headers: {
			'content-type': file.headers.get('content-type') ?? 'application/octet-stream',
			'cache-control': 'public, max-age=31536000, immutable',
			'x-content-type-options': 'nosniff',
			// SVG logo aynı kökenden sunulur: içindeki betik ve dış kaynak çalışmasın
			'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
		}
	});
};
