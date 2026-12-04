import { getRequestEvent, query, form, requested } from '$app/server';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission } from '#lib/server/acl.js';
import { ResultAsync } from 'neverthrow';
import { throwError, throwFormError, mapUnknownToError } from '#lib/server/error.js';
import { toPbPayload } from '#lib/utils/transform-params-helper.js';
import { SETTINGS_ID, invalidateAppSettings } from '#lib/server/settings.js';

import { settingsFormSchema } from './page.shared';

const RESOURCE = 'settings.system.application'; // yetki kaynağı (acl_resources.key)

// Tek kayıt, sabit id (migration 1757107393_initial_settings)
export const getSettings = query(async () => {
	await requirePermission(RESOURCE, 'view'); // 🔒

	const { locals } = getRequestEvent();

	const result = await ResultAsync.fromPromise(locals.pb.collection(Collections.SysSettings).getOne(SETTINGS_ID), mapUnknownToError);

	if (result.isErr()) {
		throwError(result.error);
	}

	return result.value;
});

export const updateSettings = form(settingsFormSchema, async (params) => {
	await requirePermission(RESOURCE, 'update'); // 🔒

	const { locals } = getRequestEvent();

	const result = await ResultAsync.fromPromise(locals.pb.collection(Collections.SysSettings).update(SETTINGS_ID, toPbPayload(params)), mapUnknownToError);

	if (result.isErr()) {
		throwFormError(result.error, params);
	}

	invalidateAppSettings(); // sonraki istek (başlık, logo, bakım modu) yeni değerleri okur
	await requested(getSettings, 1).refreshAll();

	return result.value;
});
