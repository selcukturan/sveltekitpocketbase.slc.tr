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

const level = v.pipe(v.number(), v.integer(), v.minValue(0));

export const ROLES = defineTable({
	defaultSort: '',
	perPage: 1000,
	columns: {
		label: { label: 'acc_label', width: 'minmax(180px,2fr)', edit: v.pipe(v.string(), v.trim(), v.minLength(3, 'acc_label_min')) },
		type: { label: 'acc_role_type', width: '130px', options: ROLE_TYPES, edit: true },
		level: { label: 'acc_role_level', type: 'number', width: '90px', edit: level },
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

export const deleteManySchema = v.object({ ids: v.pipe(v.array(v.pipe(v.string(), v.nonEmpty())), v.minLength(1), v.maxLength(1000)) });
