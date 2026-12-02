import { getRequestEvent, query, form, command, requested } from '$app/server';
import { error, invalid } from '@sveltejs/kit';
import { ResultAsync } from 'neverthrow';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission } from '#lib/server/acl.js';
import { throwError, throwFormError, mapUnknownToError } from '#lib/server/error.js';
import { ACTIONS, actionCreateSchema, deleteManySchema, type ActionRow } from './page.shared';

// İşlem düzenleme. Okuma ve yazma kullanıcının kendi oturumuyla (PocketBase kuralları ikinci katman: yazma yönetici rolleri).
const RESOURCE = 'settings.acl.actions';
const BATCH_SIZE = 50; // PocketBase batch API'nin varsayılan istek sınırı

type DbAction = { id: string; key: string; label: string; sort: number };

const pb = () => getRequestEvent().locals.pb;
const read = async <T>(promise: Promise<T>): Promise<T> => {
	const result = await ResultAsync.fromPromise(promise, mapUnknownToError);
	if (result.isErr()) throwError(result.error);
	return result.value;
};
const loadActions = () => read(pb().collection(Collections.AclActions).getFullList({ fields: 'id,key,label,sort', sort: 'sort' })) as Promise<DbAction[]>;
const loadResourceActions = () => read(pb().collection(Collections.AclResources).getFullList({ fields: 'actions' })) as unknown as Promise<{ actions: string[] }[]>;

const refresh = () => requested(getActions, 1).refreshAll();

// Okuma (sayfalamasız: dizi döner). Kullanım: işlemin tanımlı olduğu kaynak sayısı.
export const getActions = query(ACTIONS.listParamsSchema, async () => {
	await requirePermission(RESOURCE, 'view'); // 🔒
	const [actions, resources] = await Promise.all([loadActions(), loadResourceActions()]);
	return actions.map((a): ActionRow => ({ ...a, used: resources.filter((r) => r.actions.includes(a.id)).length }));
});

export const createAction = form(actionCreateSchema, async (p) => {
	await requirePermission(RESOURCE, 'create'); // 🔒
	if (!/^[a-z0-9_]+$/.test(p.key)) invalid({ message: 'acl_action_key_pattern', path: ['key'] });
	const created = await ResultAsync.fromPromise(pb().collection(Collections.AclActions).create(p), mapUnknownToError);
	if (created.isErr()) throwFormError(created.error, p);
	await refresh();
	return created.value;
});

export const updateActionCells = command(ACTIONS.cellsEditSchema, async (edits) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	const patches: Record<string, Record<string, unknown>> = {};
	for (const { id, field, value } of edits) patches[id] = { ...patches[id], [field]: value ?? (field === 'sort' ? 0 : '') };
	await sendBatch(
		Object.entries(patches).map(
			([id, patch]) =>
				(b) =>
					b.collection(Collections.AclActions).update(id, patch)
		)
	);
	await refresh();
});

// `access` silinemez (sayfa erişiminin kendisi); bir kaynakta kullanılan işlem silinemez (önce kaynaklardan çıkarılır)
export const deleteActions = command(deleteManySchema, async ({ ids }) => {
	await requirePermission(RESOURCE, 'delete'); // 🔒
	const [actions, resources] = await Promise.all([loadActions(), loadResourceActions()]);
	if (actions.some((a) => ids.includes(a.id) && a.key === 'access')) error(400, 'acl_action_access_fixed', { type: 'general', errorId: 'acl' });
	if (resources.some((r) => r.actions.some((id) => ids.includes(id)))) error(400, 'acl_action_in_use', { type: 'general', errorId: 'acl' });
	await sendBatch(ids.map((id) => (b) => b.collection(Collections.AclActions).delete(id)));
	await refresh();
	return { deleted: ids.length };
});

// PocketBase batch API: paralel tekil istekler SDK'nın otomatik iptaline takılabilir; her parça atomik.
type Batch = ReturnType<ReturnType<typeof pb>['createBatch']>;
async function sendBatch(ops: ((batch: Batch) => void)[]) {
	for (let i = 0; i < ops.length; i += BATCH_SIZE) {
		const batch = pb().createBatch();
		for (const op of ops.slice(i, i + BATCH_SIZE)) op(batch);
		const sent = await ResultAsync.fromPromise(batch.send(), mapUnknownToError);
		if (sent.isErr()) throwError(sent.error);
	}
}
