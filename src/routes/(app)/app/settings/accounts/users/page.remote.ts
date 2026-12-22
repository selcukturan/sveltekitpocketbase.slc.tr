import { getRequestEvent, query, form, command, requested } from '$app/server';
import { error, invalid } from '@sveltejs/kit';
import { ClientResponseError } from 'pocketbase';
import { ResultAsync } from 'neverthrow';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission, getAcl } from '#lib/server/acl.js';
import { throwError, throwFormError, mapUnknownToError } from '#lib/server/error.js';
import { pb, read, sendInBatches } from '#lib/server/pb-helpers.js';
import { withinCeiling } from '#lib/app/acl/access.js';
import { USERS, oneParamsSchema, userCreateSchema, userUpdateSchema, deleteManySchema, type UserRow } from './page.shared';

// Kullanıcı düzenleme (sys_users). Okuma ve yazma kullanıcının kendi oturumuyla; PocketBase kuralları ikinci katman
// (yazma admin ve üstü; seviye tavanı; şifre, e-posta ve verified için manageRule). Burada aynı tavan önceden denetlenir
// (anlaşılır hata) ve kendini kilitlemeye karşı: kendini silemez, kendi rollerini değiştiremez, kendi girişini
// kapatamaz, kendi şifresini buradan değiştiremez (oturumu düşerdi).
const RESOURCE = 'settings.accounts.users';

type DbUser = Omit<UserRow, 'role' | 'roleIds' | 'manageable'> & { role: string[]; expand?: { role?: { id: string; label: string }[] } };
type DbRole = { id: string; label: string; level: number };

const FIELDS = 'id,label,email,name,surname,role,verified,created,expand.role.id,expand.role.label';
const toRow = (u: DbUser, allows: (roleIds: string[]) => boolean): UserRow => ({
	id: u.id,
	label: u.label,
	email: u.email,
	name: u.name,
	surname: u.surname,
	role: (u.expand?.role ?? []).map((r) => r.label),
	roleIds: u.role,
	verified: u.verified,
	created: u.created,
	manageable: allows(u.role)
});

const loadRoles = () => read(pb().collection(Collections.AclRoles).getFullList({ fields: 'id,label,level', sort: 'level,label' })) as Promise<DbRole[]>;
// Hedef kullanıcıların rolleri (tavan denetimi için); değerler filtreye yer tutucuyla bağlanır
const loadUsers = (ids: string[]) => {
	const filter = pb().filter(ids.map((_, i) => `id = {:id${i}}`).join(' || '), Object.fromEntries(ids.map((id, i) => [`id${i}`, id])));
	return read(pb().collection(Collections.SysUsers).getFullList({ fields: 'id,role,verified', filter })) as Promise<{ id: string; role: string[]; verified: boolean }[]>;
};

const fail = (message: string): never => error(400, message, { type: 'general', errorId: 'accounts' });

/** İşlemi yapanın seviyeleri ve id'si; seviye tavanı denetimi (hedef kullanıcıların ve verilecek rollerin seviyeleri). */
async function ceiling() {
	const [{ roles: mine }, roles] = await Promise.all([getAcl(), loadRoles()]);
	const levelOf = new Map(roles.map((r) => [r.id, r.level ?? 0]));
	const myLevels = mine.map((r) => r.level);
	return {
		me: getRequestEvent().locals.user?.id ?? '',
		allows: (roleIds: string[]) =>
			withinCeiling(
				myLevels,
				roleIds.map((id) => levelOf.get(id) ?? Infinity)
			) // bilinmeyen rol: geçmez
	};
}

// PocketBase şifre hatalarını formdaki alt çizgili alanlara yönlendirir (password → _password)
function throwUserFormError(err: unknown, data: Record<string, unknown>): never {
	if (err instanceof ClientResponseError && err.status === 400) {
		const fields = (err.response?.data ?? {}) as Record<string, unknown>;
		for (const key of ['password', 'passwordConfirm']) {
			if (key in fields) {
				fields[`_${key}`] = fields[key];
				delete fields[key];
			}
		}
	}
	throwFormError(err, data);
}

const refresh = () => requested(getUsers, 1).refreshAll();

// ------------------------------------------------------------------------------------------------------------------------------
// Okuma (sayfalamalı). Rol adları expand ile (seviyesi 1–299 olan kullanıcı yalnızca kendi rollerini okur)

export const getUsers = query(USERS.listParamsSchema, async (params) => {
	await requirePermission(RESOURCE, 'view'); // 🔒
	const { locals } = getRequestEvent();
	const filter = USERS.filters.toPb(locals.pb, params.filterData);
	const [result, { allows }] = await Promise.all([
		read(pb().collection(Collections.SysUsers).getList(params.page, params.perPage, { filter, sort: params.options.sort, expand: 'role', fields: FIELDS })),
		ceiling()
	]);
	return { ...result, items: (result.items as unknown as DbUser[]).map((u) => toRow(u, allows)) };
});

export const getUser = query(oneParamsSchema, async ({ id }) => {
	await requirePermission(RESOURCE, 'view'); // 🔒
	const [user, { allows }] = await Promise.all([read(pb().collection(Collections.SysUsers).getOne(id, { expand: 'role', fields: FIELDS })), ceiling()]);
	return toRow(user as unknown as DbUser, allows);
});

// ------------------------------------------------------------------------------------------------------------------------------
// Yazma

// Ad ve soyad kırpılır (label hook'ta bunlardan üretilir); yalnızca boşluksa alan zorunlu hatası (ikisi birlikte döner)
function trimNames<T extends { name: string; surname: string }>(p: T): T {
	const name = p.name.trim();
	const surname = p.surname.trim();
	const issues = [!name && { message: 'err_required', path: ['name'] }, !surname && { message: 'err_required', path: ['surname'] }].filter((i) => !!i);
	if (issues.length) invalid(...issues);
	return { ...p, name, surname };
}

export const createUser = form(userCreateSchema, async (p) => {
	await requirePermission(RESOURCE, 'create'); // 🔒
	const { allows } = await ceiling();
	if (!allows(p.role)) invalid({ message: 'acc_level_ceiling', path: ['role'] });
	if (p._password !== p._passwordConfirm) invalid({ message: 'acc_password_mismatch', path: ['_passwordConfirm'] });

	const { _password, _passwordConfirm, ...data } = trimNames(p);
	const created = await ResultAsync.fromPromise(
		pb()
			.collection(Collections.SysUsers)
			.create({ ...data, password: _password, passwordConfirm: _passwordConfirm }),
		mapUnknownToError
	);
	if (created.isErr()) throwUserFormError(created.error, p);
	await refresh();
	return { id: created.value.id };
});

export const updateUser = form(userUpdateSchema, async (p) => {
	await requirePermission(RESOURCE, 'update'); // 🔒
	const [{ me, allows }, [current]] = await Promise.all([ceiling(), loadUsers([p.id])]);
	if (!current) error(404, 'error_not_found', { type: 'general', errorId: 'accounts' });
	if (!allows(current.role)) fail('acc_level_ceiling');
	if (!allows(p.role)) invalid({ message: 'acc_level_ceiling', path: ['role'] });
	if (p.id === me) {
		const roles = new Set(p.role); // tekrarlı id ile sayı tutturulup bir rol düşürülemesin
		const same = roles.size === current.role.length && current.role.every((id) => roles.has(id));
		if (!same) invalid({ message: 'acc_self_roles', path: ['role'] });
		if (!p.verified) invalid({ message: 'acc_self_verified', path: ['verified'] });
		if (p._password) invalid({ message: 'acc_self_password', path: ['_password'] });
	}
	if (p._password !== p._passwordConfirm) invalid({ message: 'acc_password_mismatch', path: ['_passwordConfirm'] });

	const { id, _password, _passwordConfirm, ...data } = trimNames(p);
	const updated = await ResultAsync.fromPromise(
		pb()
			.collection(Collections.SysUsers)
			.update(id, _password ? { ...data, password: _password, passwordConfirm: _passwordConfirm } : data),
		mapUnknownToError
	);
	if (updated.isErr()) throwUserFormError(updated.error, p);
	await refresh();
	return { id };
});

// Silme: kişisel izin satırları cascade ile silinir; bildirimlerdeki gönderen/alıcı ilişkisi boşalır
export const deleteUsers = command(deleteManySchema, async ({ ids }) => {
	await requirePermission(RESOURCE, 'delete'); // 🔒
	const [{ me, allows }, users] = await Promise.all([ceiling(), loadUsers(ids)]);
	if (ids.includes(me)) fail('acc_self_delete');
	if (users.some((u) => !allows(u.role))) fail('acc_level_ceiling');
	const failure = await sendInBatches(pb(), ids, (b, id) => b.collection(Collections.SysUsers).delete(id));
	if (failure) throwError(failure); // hata olunca tabloyu istemci tazeler (dt.createRowDelete)
	await refresh();
	return { deleted: ids.length };
});
