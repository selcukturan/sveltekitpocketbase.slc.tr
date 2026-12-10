import { getRequestEvent, form } from '$app/server';
import { redirect } from '@sveltejs/kit';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission } from '#lib/server/acl.js';
import { ResultAsync } from 'neverthrow';
import { throwFormError, mapUnknownToError } from '#lib/server/error.js';

import { sendSchema } from './page.shared';

const RESOURCE = 'developments.components.notifications'; // yetki kaynağı (acl_resources.key)

// message alanı PocketBase editörü (HTML): düz metin kaçışlanır, satır sonları <br> olur
const toHtml = (text: string) => `<p>${text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '<br>')}</p>`;

// Oturumdaki kullanıcı kendine bildirim gönderir. PocketBase kuralı: from gönderenin kendisi; etiketi (from_label)
// PocketBase hook'u from'dan yazar (pb_hooks/utils.js → applyLabels), burada gönderilmez. Alıcı listesi (to) boş değilse
// rol şartı yok. Bildirim canlı akışla (SSE) üst çubuktaki panele düşer.
export const sendToMe = form(sendSchema, async (params) => {
	await requirePermission(RESOURCE); // 🔒

	const { locals } = getRequestEvent();
	const me = locals.user;
	if (!me?.id) redirect(307, '/login'); // requirePermission zaten yönlendirir; tip için

	const result = await ResultAsync.fromPromise(
		locals.pb.collection(Collections.SysNotification).create({
			from: me.id,
			to: [me.id],
			title: params.title,
			message: toHtml(params.message),
			type: params.type
		}),
		mapUnknownToError
	);

	if (result.isErr()) {
		throwFormError(result.error, params);
	}

	return { id: result.value.id };
});
