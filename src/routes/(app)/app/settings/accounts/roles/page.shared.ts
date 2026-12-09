import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { AclRolesStatusOptions, AclRolesTypeOptions } from '#lib/types/pocketbase-types.js';
import { defineTable } from '#lib/components/ui/datatable/utils/table.js'; // saf: sunucuda da kullanılır

// Rol düzenleme ekranının istemci ve sunucuda ortak tanımları (acl_roles). Alan adları ve değerler PocketBase ile aynı.
// Yetkiyi seviye (level) verir: PocketBase kuralları ve "her şeye izinli" (500 ve üstü) seviyeye bakar; tip açıklamadır.

export const ROLE_TYPES = Object.values(AclRolesTypeOptions);
export const ROLE_STATUSES = Object.values(AclRolesStatusOptions);

// Yeni rolde tip seçilince seviye bununla dolar (değiştirilebilir; aralara yeni seviye girer, ör. 250)
export const TYPE_LEVELS: Record<string, number> = { demo: 0, user: 100, superuser: 200, admin: 300, superadmin: 400, system: 500, developer: 600 };

/**
 * Tipin geçerli seviye aralığı: kendi tabanından bir sonraki tipin tabanının bir eksiğine kadar (user: 100–199). En üst
 * tipin (developer) üst sınırı yok. Bilinmeyen tip: undefined.
 */
export function levelRange(type: string): { min: number; max: number | null } | undefined {
	const min = TYPE_LEVELS[type];
	if (min === undefined) return undefined;
	const above = Object.values(TYPE_LEVELS).filter((level) => level > min);
	return { min, max: above.length ? Math.min(...above) - 1 : null };
}
export const levelInRange = (type: string, level: number) => {
	const range = levelRange(type);
	return range !== undefined && level >= range.min && (range.max === null || level <= range.max);
};
export const formatRange = (type: string) => {
	const range = levelRange(type);
	return range ? (range.max === null ? `${range.min}+` : `${range.min}–${range.max}`) : '';
};

export const ROLES = defineTable({
	defaultSort: '',
	perPage: 1000,
	columns: {
		label: { label: 'acc_label', width: 'minmax(180px,2fr)', edit: v.pipe(v.string(), v.trim(), v.minLength(3, 'acc_label_min')) },
		// tip ve seviye birlikte değişir (seviye tipin aralığında olmalı): yalnızca drawer'da düzenlenir, hücrede değil
		type: { label: 'acc_role_type', width: '130px' },
		level: { label: 'acc_role_level', type: 'number', width: '90px' },
		status: { label: 'acc_role_status', width: '110px', options: ROLE_STATUSES, edit: true },
		users: { label: 'acc_role_users', type: 'number', width: '110px' }
	}
});
// manageable: oturumdaki kullanıcı bu rolü yönetebilir mi (seviye tavanı; değilse sil düğmesi ve hücre düzenleme kapalı)
export type RoleRow = { id: string; label: string; type: string; level: number; status: string; users: number; manageable: boolean };

// level: 0 geçerli (demo); Number girdisi "zorunlu" için 0'ı reddettiği için isteğe bağlı, sınırı min ile
export const roleCreateSchema = v.object({
	...input.Text('label', { min: 3, max: 255 }),
	...input.Select('type', { values: ROLE_TYPES }),
	...input.Number('level', { required: false, onlyInt: true, min: 0 }),
	...input.Select('status', { values: ROLE_STATUSES })
});

export const roleUpdateSchema = v.object({ ...input.Hidden('id'), ...roleCreateSchema.entries });

export const deleteManySchema = v.object({ ids: v.pipe(v.array(v.pipe(v.string(), v.nonEmpty())), v.minLength(1), v.maxLength(1000)) });
