import { getRequestEvent, form, query } from '$app/server';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission } from '#lib/server/acl.js';
import { ResultAsync } from 'neverthrow';
import { throwError, mapUnknownToError } from '#lib/server/error.js';

import { optionalSchema, requiredSchema } from './page.shared';

const RESOURCE = 'developments.components.drawer_form'; // yetki kaynağı (acl_resources.key)

// Formlar yalnızca doğrular: geçerli gönderim hiçbir yere yazılmaz. Başarıda bir değer döner (Form, form.result
// değişince değişiklik durumunu temizler).
export const saveOptional = form(optionalSchema, async () => {
	await requirePermission(RESOURCE); // 🔒
	return { saved: true };
});

export const saveRequired = form(requiredSchema, async () => {
	await requirePermission(RESOURCE); // 🔒
	return { saved: true };
});

// Relation girdileri seçili kaydın adını veritabanından okur; "dolu" veri için demo koleksiyonlarından birkaç gerçek id
// (yalnızca okuma).
export const getRelationIds = query(async () => {
	await requirePermission(RESOURCE); // 🔒

	const { locals } = getRequestEvent();
	const ids = (collection: Collections) =>
		ResultAsync.fromPromise(locals.pb.collection(collection).getList(1, 3, { fields: 'id', sort: 'created' }), mapUnknownToError).map((list) =>
			list.items.map((item) => item.id)
		);

	const result = await ResultAsync.combine([ids(Collections.DemoRelationInputSingle), ids(Collections.DemoRelationInputMultiple)]);
	if (result.isErr()) throwError(result.error);

	const [single, multiple] = result.value;
	return { single, multiple };
});
