import { query, form, command, requested } from '$app/server';
import { error, invalid } from '@sveltejs/kit';
import { ResultAsync } from 'neverthrow';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission, invalidateAcl } from '#lib/server/acl.js';
import { pageExists } from '#lib/server/routes.js';
import { throwError, throwFormError, mapUnknownToError } from '#lib/server/error.js';
import { pb, read, sendInBatches } from '#lib/server/pb-helpers.js';
import { buildTree, type MenuNode } from '#lib/app/menu/tree.js';
import { getMyAccess } from '#lib/remotes/acl.remote.js';
import {
	RESOURCES,
	resourceCreateSchema,
	resourceUpdateSchema,
	deleteManySchema,
	checkResource,
	PROTECTED_KEY,
	PROTECTED_ACTIONS,
	type ResourceRow,
	type ResourceDraft,
	type Kind
} from './page.shared';

// Kaynak (menü) düzenleme. Okuma ve yazma kullanıcının kendi oturumuyla (PocketBase kuralları ikinci katman:
// yazma yönetici rolleri). Kurallar page.shared.ts → checkResource; href gerçek bir sayfa olmalı (server/routes.ts).
const RESOURCE = 'settings.acl.resources';

type DbResource = Omit<ResourceRow, 'depth' | 'actions' | 'actionIds'> & { actions: string[] };
type DbAction = { id: string; key: string; label: string; sort: number };

const loadResources = () => read(pb().collection(Collections.AclResources).getFullList({ sort: 'sort' })) as unknown as Promise<DbResource[]>;
const loadActions = () => read(pb().collection(Collections.AclActions).getFullList({ fields: 'id,key,label,sort', sort: 'sort' })) as Promise<DbAction[]>;

// Kurallar için bağlam (tüm kaynaklar, erişim işleminin id'si, sayfa denetimi)
async function context() {
	const [resources, actions] = await Promise.all([loadResources(), loadActions()]);
	const ctx = {
		resources,
		accessActionId: actions.find((a) => a.key === 'access')?.id ?? '',
		protectedActionIds: actions.filter((a) => PROTECTED_ACTIONS.includes(a.key)).map((a) => a.id),
		pageExists
	};
	return { resources, actions, ctx };
}

// Yazmalardan sonra: istemcinin istediği tablolar ve kullanıcının menüsü (kaynaklar menüdür) aynı yanıtta tazelenir
async function refresh() {
	await requested(getResources, 1).refreshAll();
	invalidateAcl();
	void getMyAccess().refresh();
}

// ------------------------------------------------------------------------------------------------------------------------------
// Okuma (sayfalamasız: dizi döner; tablo sayfalama ve sayfa boyutu kutusunu göstermez)

export const getResources = query(RESOURCES.listParamsSchema, async () => {
	await requirePermission(RESOURCE, 'view'); // 🔒
	const [resources, actions] = await Promise.all([loadResources(), loadActions()]);
	const keyOf = new Map(actions.map((a) => [a.id, a.key]));
	const byId = new Map(resources.map((r) => [r.id, r]));
	const rows: ResourceRow[] = [];
	const walk = (nodes: MenuNode[], depth: number) => {
		for (const node of nodes) {
			const r = byId.get(node.id)!;
			rows.push({
				id: r.id,
				key: r.key,
				label: r.label,
				kind: r.kind,
				parent: r.parent,
				depth,
				icon: r.icon,
				href: r.href,
				match: r.match,
				sort: r.sort,
				active: r.active,
				hidden: r.hidden,
				actions: r.actions.map((id) => keyOf.get(id) ?? id),
				actionIds: r.actions
			});
			walk(node.children, depth + 1);
		}
	};
	walk(buildTree(resources.map((r) => ({ id: r.id, parent_id: r.parent || null, title: r.label, sort: r.sort }))), 0);
	return rows;
});

// Formdaki işlem seçenekleri (işlemler kendi sayfasında düzenlenir: settings.acl.actions)
export const getActionOptions = query(async () => {
	await requirePermission(RESOURCE, 'view'); // 🔒
	return loadActions();
});

// ------------------------------------------------------------------------------------------------------------------------------
// Kaynaklar

const toIssues = (issues: Record<string, string>) => Object.entries(issues).map(([field, message]) => ({ message, path: [field] }));

export const createResource = form(resourceCreateSchema, async (p) => {
	await requirePermission(RESOURCE, 'create'); // 🔒
	const { ctx } = await context();
	const draft: ResourceDraft = { key: p.key, kind: p.kind as Kind, parent: p.parent, icon: p.icon, href: p.href, match: p.match, actions: p.actions, active: p.active };
	const issues = checkResource(draft, ctx);
	if (Object.keys(issues).length) invalid(...toIssues(issues));

	const created = await ResultAsync.fromPromise(
		pb()
			.collection(Collections.AclResources)
			.create({ ...p, match: p.href ? p.match : '' }),
		mapUnknownToError
	);
	if (created.isErr()) throwFormError(created.error, p);
	await refresh();
	return created.value;
});

export const updateResource = form(resourceUpdateSchema, async (p) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	const { resources, ctx } = await context();
	const current = resources.find((r) => r.id === p.id);
	if (!current) error(404, 'error_not_found', { type: 'general', errorId: 'acl' });
	// Anahtar ve tür değişmez (formda yok); diğerleri formdan
	const draft: ResourceDraft = {
		id: p.id,
		key: current.key,
		kind: current.kind,
		parent: p.parent,
		icon: p.icon,
		href: p.href,
		match: p.match,
		actions: p.actions,
		active: p.active
	};
	const issues = checkResource(draft, ctx);
	if (Object.keys(issues).length) invalid(...toIssues(issues));

	const { id, ...data } = p;
	const updated = await ResultAsync.fromPromise(
		pb()
			.collection(Collections.AclResources)
			.update(id, { ...data, match: p.href ? p.match : '' }),
		mapUnknownToError
	);
	if (updated.isErr()) throwFormError(updated.error, p);
	await refresh();
	return updated.value;
});

// Hücre düzenleme: kayıt bazında birleştirilir, her kayıt kurallardan geçer (ilk ihlal 400 ile döner, hiçbiri yazılmaz)
export const updateResourceCells = command(RESOURCES.cellsEditSchema, async (edits) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	const { resources, ctx } = await context();
	const patches: Record<string, Record<string, unknown>> = {};
	for (const { id, field, value } of edits) patches[id] = { ...patches[id], [field]: value ?? (field === 'sort' ? 0 : '') };

	for (const [id, patch] of Object.entries(patches)) {
		const current = resources.find((r) => r.id === id);
		if (!current) error(404, 'error_not_found', { type: 'general', errorId: 'acl' });
		const next = { ...current, ...patch } as DbResource;
		const issues = Object.values(checkResource({ ...next, id }, ctx));
		if (issues.length) error(400, issues[0], { type: 'general', errorId: 'acl' });
	}
	const failure = await sendInBatches(pb(), Object.entries(patches), (b, [id, patch]) => b.collection(Collections.AclResources).update(id, patch));
	if (failure) throwError(failure); // hata olunca tabloyu istemci tazeler (dt.createCellEdit)
	await refresh();
});

// Silme: alt kaynağı olan silinemez (PocketBase ilişkiyi sessizce boşaltır, çocuklar köke düşerdi). İzinleri cascade ile silinir.
export const deleteResources = command(deleteManySchema, async ({ ids }) => {
	await requirePermission(RESOURCE, 'delete'); // 🔒
	const resources = await loadResources();
	const deleting = new Set(ids);
	if (resources.some((r) => r.key === PROTECTED_KEY && deleting.has(r.id))) error(400, 'acl_res_protected', { type: 'general', errorId: 'acl' });
	if (resources.some((r) => r.parent && deleting.has(r.parent) && !deleting.has(r.id))) error(400, 'acl_has_children', { type: 'general', errorId: 'acl' });
	// Çocuklar önce (aynı istekte üst ve alt birlikte silinebilir). Üst zinciri döngüye girerse (bozuk veri) ilk tekrarda
	// durur; kurallar döngüye izin vermez ama sonsuz özyineleme sunucuyu düşürürdü (access.ts → resourceTrail gibi).
	const parentOf = new Map(resources.map((r) => [r.id, r.parent]));
	const depth = (id: string): number => {
		const seen = new Set<string>();
		for (let parent = parentOf.get(id); parent && !seen.has(parent); parent = parentOf.get(parent)) seen.add(parent);
		return seen.size;
	};
	const ordered = [...ids].sort((a, b) => depth(b) - depth(a));
	const failure = await sendInBatches(pb(), ordered, (b, id) => b.collection(Collections.AclResources).delete(id));
	if (failure) throwError(failure); // hata olunca tabloyu istemci tazeler (dt.createRowDelete)
	await refresh();
	return { deleted: ids.length };
});
