import { query, form, command, requested } from '$app/server';
import { error, invalid } from '@sveltejs/kit';
import { ResultAsync } from 'neverthrow';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission, getAcl } from '#lib/server/acl.js';
import { throwError, throwFormError, mapUnknownToError } from '#lib/server/error.js';
import { pb, read, sendInBatches } from '#lib/server/pb-helpers.js';
import { withinCeiling } from '#lib/app/acl/access.js';
import { getMyAccess } from '#lib/remotes/acl.remote.js';
import { ROLES, roleCreateSchema, roleUpdateSchema, deleteManySchema, levelInRange, type RoleRow } from './page.shared';

// Rol düzenleme (acl_roles). Okuma ve yazma kullanıcının kendi oturumuyla; PocketBase kuralları ikinci katman (yazma admin
// ve üstü, seviye tavanı). Burada aynı tavan önceden denetlenir (anlaşılır hata), seviye tipin aralığında olmalı
// (page.shared.ts → levelRange) ve kendini kilitlemeye karşı: kendi rolünü silemez, pasif yapamaz, seviyesini düşüremez.
const RESOURCE = 'settings.accounts.roles';

type DbRole = Omit<RoleRow, 'users' | 'manageable'>;

const loadRoles = () => read(pb().collection(Collections.AclRoles).getFullList({ fields: 'id,label,type,level,status', sort: 'level,label' })) as Promise<DbRole[]>;
const loadUserRoles = () => read(pb().collection(Collections.SysUsers).getFullList({ fields: 'role' })) as Promise<{ role: string[] }[]>;

const fail = (message: string): never => error(400, message, { type: 'general', errorId: 'accounts' });

async function refresh() {
	await requested(getRoles, 1).refreshAll();
	void getMyAccess().refresh(); // kendi rolünün adı ya da seviyesi değişmiş olabilir
}

// Okuma (sayfalamasız: dizi döner). Kullanıcı sayısı: görebildiği kullanıcılar arasında (admin ve üstü hepsini görür)
export const getRoles = query(ROLES.listParamsSchema, async () => {
	await requirePermission(RESOURCE, 'view'); // 🔒
	const [roles, users, { roles: mine }] = await Promise.all([loadRoles(), loadUserRoles(), getAcl()]);
	const myLevels = mine.map((r) => r.level);
	return roles.map((r): RoleRow => ({
		...r,
		level: r.level ?? 0,
		users: users.filter((u) => u.role.includes(r.id)).length,
		manageable: withinCeiling(myLevels, [r.level ?? 0])
	}));
});

// Form (oluşturma ve güncelleme) kuralları: alan → çeviri anahtarı. current: güncellenen rolün şimdiki hâli.
type RoleDraft = { type: string; level: number; status: string };
async function checkRole(next: RoleDraft, current?: DbRole & { id: string }) {
	const { roles: mine } = await getAcl();
	const myLevels = mine.map((r) => r.level);
	if (!levelInRange(next.type, next.level)) invalid({ message: 'acc_level_range', path: ['level'] });
	if (current && !withinCeiling(myLevels, [current.level ?? 0])) fail('acc_level_ceiling');
	if (!withinCeiling(myLevels, [next.level])) invalid({ message: 'acc_level_ceiling', path: ['level'] });
	if (current && mine.some((r) => r.id === current.id)) {
		if (next.status !== 'active') invalid({ message: 'acc_own_role', path: ['status'] });
		if (next.level < (current.level ?? 0)) invalid({ message: 'acc_own_role', path: ['level'] });
	}
}

export const createRole = form(roleCreateSchema, async (p) => {
	await requirePermission(RESOURCE, 'create'); // 🔒
	await checkRole(p);
	const created = await ResultAsync.fromPromise(pb().collection(Collections.AclRoles).create(p), mapUnknownToError);
	if (created.isErr()) throwFormError(created.error, p);
	await refresh();
	return created.value;
});

export const updateRole = form(roleUpdateSchema, async (p) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	const current = (await loadRoles()).find((r) => r.id === p.id);
	if (!current) error(404, 'error_not_found', { type: 'general', errorId: 'accounts' });
	await checkRole(p, current);
	const { id, ...data } = p;
	const updated = await ResultAsync.fromPromise(pb().collection(Collections.AclRoles).update(id, data), mapUnknownToError);
	if (updated.isErr()) throwFormError(updated.error, p);
	await refresh();
	return updated.value;
});

// Hücre düzenleme: ad ve durum (tip ve seviye yalnızca formda; tablo şeması başka alanı kabul etmez)
export const updateRoleCells = command(ROLES.cellsEditSchema, async (edits) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	const [roles, { roles: mine }] = await Promise.all([loadRoles(), getAcl()]);
	const myLevels = mine.map((r) => r.level);
	const patches: Record<string, Record<string, unknown>> = {};
	for (const { id, field, value } of edits) patches[id] = { ...patches[id], [field]: value ?? '' };

	for (const [id, patch] of Object.entries(patches)) {
		const current = roles.find((r) => r.id === id);
		if (!current) error(404, 'error_not_found', { type: 'general', errorId: 'accounts' });
		if (!withinCeiling(myLevels, [current.level ?? 0])) fail('acc_level_ceiling');
		if (mine.some((r) => r.id === id) && patch.status !== undefined && patch.status !== 'active') fail('acc_own_role');
	}
	const failure = await sendInBatches(pb(), Object.entries(patches), (b, [id, patch]) => b.collection(Collections.AclRoles).update(id, patch));
	if (failure) throwError(failure); // hata olunca tabloyu istemci tazeler (dt.createCellEdit)
	await refresh();
});

// Kullanıcısı olan rol silinemez (önce kullanıcılardan çıkarılır); izin satırları cascade ile silinir
export const deleteRoles = command(deleteManySchema, async ({ ids }) => {
	await requirePermission(RESOURCE, 'delete'); // 🔒
	const [roles, users, { roles: mine }] = await Promise.all([loadRoles(), loadUserRoles(), getAcl()]);
	const deleting = roles.filter((r) => ids.includes(r.id));
	if (
		!withinCeiling(
			mine.map((r) => r.level),
			deleting.map((r) => r.level ?? 0)
		)
	)
		fail('acc_level_ceiling');
	if (mine.some((r) => ids.includes(r.id))) fail('acc_own_role');
	if (users.some((u) => u.role.some((id) => ids.includes(id)))) fail('acc_role_in_use');
	const failure = await sendInBatches(pb(), ids, (b, id) => b.collection(Collections.AclRoles).delete(id));
	if (failure) throwError(failure); // hata olunca tabloyu istemci tazeler (dt.createRowDelete)
	await refresh();
	return { deleted: ids.length };
});
