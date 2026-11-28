import { getRequestEvent, form } from '$app/server';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission } from '#lib/server/acl.js';
import { ResultAsync } from 'neverthrow';
import { throwFormError, mapUnknownToError } from '#lib/server/error.js';
import { toPbPayload } from '#lib/utils/transform-params-helper.js';

import { recordSchema } from './page.shared';

const RESOURCE = 'developments.components.form'; // yetki kaynağı (acl_resources.key)

// Kayıt Basit CRUD'un koleksiyonuna yazılır (demo_crud; PocketBase kuralı: aktif rolü olan herkes oluşturabilir)
export const createRecord = form(recordSchema, async (params) => {
	await requirePermission(RESOURCE); // 🔒

	const { locals } = getRequestEvent();

	const result = await ResultAsync.fromPromise(locals.pb.collection(Collections.DemoCrud).create(toPbPayload(params)), mapUnknownToError);

	if (result.isErr()) {
		throwFormError(result.error, params);
	}

	return { id: result.value.id };
});
