import { getRequestEvent, form } from '$app/server';
import { error, redirect } from '@sveltejs/kit';
import { Collections } from '#lib/types/pocketbase-types.js';
import { getAcl, requirePermission } from '#lib/server/acl.js';
import { isDemoUser } from '#lib/app/acl/access.js';
import { randomLoremNotification } from '#lib/app/demo-data.js';
import { ResultAsync } from 'neverthrow';
import { throwFormError, mapUnknownToError } from '#lib/server/error.js';

import { sendSchema, demoSendSchema } from './page.shared';

const RESOURCE = 'developments.components.notifications'; // yetki kaynağı (acl_resources.key)

// message alanı PocketBase editörü (HTML): düz metin kaçışlanır, satır sonları <br> olur
const toHtml = (text: string) => `<p>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '<br>')}</p>`;

// Oturumdaki kullanıcı kendine bildirim gönderir. PocketBase kuralı: from gönderenin kendisi; etiketi (from_label)
// PocketBase hook'u from'dan yazar (pb_hooks/utils.js → applyLabels), burada gönderilmez. Alıcı listesi (to) boş değilse
// rol şartı yok. Bildirim canlı akışla (SSE) üst çubuktaki panele düşer.
async function sendToSelf(fields: { title: string; message: string; type: string }, params: Record<string, unknown>) {
	const { locals } = getRequestEvent();
	const me = locals.user;
	if (!me?.id) redirect(307, '/login'); // requirePermission zaten yönlendirir; tip için

	const result = await ResultAsync.fromPromise(
		locals.pb.collection(Collections.SysNotification).create({ from: me.id, to: [me.id], title: fields.title, message: toHtml(fields.message), type: fields.type }),
		mapUnknownToError
	);
	if (result.isErr()) throwFormError(result.error, params);
	return { id: result.value.id };
}

// Başlığı ve metni kullanıcı yazar. Demo hesabı tüm ziyaretçilerde ortak olduğu için demo kullanıcısına kapalı:
// yazdığı metin aynı hesabı kullanan herkesin zilinde görünürdü. Demo kullanıcısı sendDemo'yu kullanır.
export const sendToMe = form(sendSchema, async (params) => {
	await requirePermission(RESOURCE); // 🔒
	if (isDemoUser((await getAcl()).roles)) error(403, 'error_forbidden', { type: 'general', errorId: 'forbidden' });
	return sendToSelf(params, params);
});

// Yalnızca tür seçilir; başlık ve metin sunucuda rastgele (lorem ipsum) üretilir. Sayfa demo kullanıcısına bunu gösterir.
export const sendDemo = form(demoSendSchema, async (params) => {
	await requirePermission(RESOURCE); // 🔒
	return sendToSelf({ ...randomLoremNotification(), type: params.type }, params);
});
