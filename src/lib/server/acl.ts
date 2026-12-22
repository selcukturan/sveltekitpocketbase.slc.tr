import { getRequestEvent } from '$app/server';
import { error, redirect } from '@sveltejs/kit';
import { ResultAsync } from 'neverthrow';
import { Collections } from '#lib/types/pocketbase-types.js';
import { mapUnknownToError, throwError } from '#lib/server/error.js';
import { getAppSettings } from '#lib/server/settings.js';
import { resolvePermissions, can, ACCESS, type Access, type AclAction, type AclPermission, type AclResource, type AclRole } from '#lib/app/acl/access.js';

// Yetki: sunucu tarafı (remote fonksiyonlar). Kayıtlar kullanıcının kendi PocketBase oturumuyla okunur; okuma kuralları
// zaten yalnızca kendi satırlarını, rollerinin satırlarını ve Herkes satırlarını döndürür. Etkin izin app/acl/access.ts'te
// hesaplanır. Sonuç istek başına bir kez hesaplanır (aynı istekte birden çok kontrol tek okuma yapar).

export type Acl = { resources: AclResource[]; access: Access; roles: AclRole[] }; // roles: oturumdaki kullanıcının tüm rolleri (pasifler dahil)

const cache = new WeakMap<App.Locals, Promise<Acl>>();

const RESOURCE_FIELDS = 'id,key,label,kind,parent,icon,href,match,sort,active,hidden,actions';

async function load(locals: App.Locals): Promise<Acl> {
	const user = locals.user;
	if (!user?.id) return { resources: [], access: {}, roles: [] };

	const pb = locals.pb;
	const result = await ResultAsync.fromPromise(
		Promise.all([
			pb.collection(Collections.AclActions).getFullList({ fields: 'id,key' }),
			pb.collection(Collections.AclResources).getFullList({ fields: RESOURCE_FIELDS, sort: 'sort' }),
			pb.collection(Collections.AclPermissions).getFullList({ fields: 'resource,action,role,user,effect' }),
			pb.collection(Collections.SysUsers).getOne(user.id, { expand: 'role', fields: 'expand.role.id,expand.role.type,expand.role.status,expand.role.level' })
		]),
		mapUnknownToError
	);
	if (result.isErr()) throwError(result.error);

	const [actions, resources, permissions, me] = result.value;
	const roles = ((me.expand as { role?: AclRole[] } | undefined)?.role ?? []).map(({ id, type, status, level }) => ({ id, type, status, level: level ?? 0 }));
	const list = resources as unknown as AclResource[];
	const access = resolvePermissions({
		subject: { id: user.id, roles },
		actions: actions as AclAction[],
		resources: list,
		permissions: permissions as unknown as AclPermission[]
	});
	return { resources: list, access, roles };
}

/** Oturumdaki kullanıcının kaynakları ve etkin izinleri (istek başına bir kez okunur). Oturum yoksa boş. */
export function getAcl(): Promise<Acl> {
	const { locals } = getRequestEvent();
	let acl = cache.get(locals);
	if (!acl) cache.set(locals, (acl = load(locals)));
	return acl;
}

/**
 * Yetki verisi (kaynak, izin, rol) yazıldıktan sonra, getMyAccess().refresh()'ten önce: aynı istekteki getAcl() yeniden
 * okur. Çağrılmazsa yazmadan önce (requirePermission) okunan eski menü ve izinler istemciye geri gider.
 */
export function invalidateAcl(): void {
	cache.delete(getRequestEvent().locals);
}

// Bakım modunu kapatabilenler (ayarları güncelleme izni) uygulamayı kullanmaya devam eder.
const MAINTENANCE_RESOURCE = 'settings.system.application';

/** Bakım modu açık ve oturumdaki kullanıcı onu kapatamıyorsa true: uygulama bu kullanıcıya kapalıdır. */
export async function isUnderMaintenance(): Promise<boolean> {
	const { locals } = getRequestEvent();
	const settings = await getAppSettings(locals.pb);
	return settings.maintenance_mode && !can((await getAcl()).access, MAINTENANCE_RESOURCE, 'update');
}

/**
 * Yalnızca oturum isteyen remote fonksiyonun başında (kaynağa bağlı olmayan uçlar: getMyAccess, kayıt seçici): oturum
 * yoksa girişe yönlendirir (307; istemci girişe gider). Bakım ve yetki denetlemez; bunlar için requirePermission.
 * Düz sunucu fonksiyonudur, remote değil: kendi başına çağrılabilen bir uç oluşturmaz.
 */
export function requireUser(): void {
	if (!getRequestEvent().locals.user?.id) redirect(307, '/login');
}

/**
 * Remote fonksiyonun başında: oturum yoksa girişe yönlendirir (requireUser), bakım modunda 503,
 * izin yoksa 403 fırlatır. `await requirePermission('data_table.crud.simple', 'update')`. İşlem verilmezse erişim (access).
 * Bakım denetimi burada olduğu için sayfa açık kalsa ya da uç doğrudan çağrılsa da işlem yapılamaz
 * (sayfa tarafında `(app)/+layout.server.ts` bakım ekranını gösterir).
 */
export async function requirePermission(resourceKey: string, action: string = ACCESS): Promise<void> {
	requireUser();
	if (await isUnderMaintenance()) error(503, 'error_maintenance', { type: 'general', errorId: 'maintenance' });
	const { access } = await getAcl();
	if (!can(access, resourceKey, action)) error(403, 'error_forbidden', { type: 'general', errorId: 'forbidden' });
}
