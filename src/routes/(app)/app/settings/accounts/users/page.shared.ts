import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { Collections } from '#lib/types/pocketbase-types.js';
import { defineTable } from '#lib/components/ui/datatable/utils/table.js'; // saf: sunucuda da kullanılır

// Kullanıcı düzenleme ekranının istemci ve sunucuda ortak tanımları (sys_users). Alan adları PocketBase ile aynı.
// verified: giriş yapabilir (koleksiyonun auth kuralı "verified = true").

export const oneParamsSchema = v.object({
	id: v.pipe(v.string(), v.nonEmpty()),
	timestamp: v.optional(v.fallback(v.number(), 0), 0)
});

export const USERS = defineTable({
	defaultSort: 'label',
	columns: {
		label: { label: 'acc_label', width: 'minmax(180px,2fr)', sortable: true, filter: true, edit: v.pipe(v.string(), v.trim(), v.nonEmpty('err_required')) },
		email: { label: 'acc_user_email', width: 'minmax(200px,2fr)', sortable: true, filter: true },
		verified: { label: 'acc_user_verified', type: 'bool', width: '90px', sortable: true, filter: true, edit: true },
		role: { label: 'acc_user_role', type: 'list', width: 'minmax(160px,1.5fr)' },
		name: { label: 'acc_user_name', width: 'minmax(120px,1fr)', sortable: true, filter: true, edit: true },
		surname: { label: 'acc_user_surname', width: 'minmax(120px,1fr)', sortable: true, filter: true, edit: true },
		created: { label: 'dt_created', type: 'datetime', width: '170px', sortable: true }
	}
});

// Satır: role rol adları (görünüm), roleIds formda. manageable: oturumdaki kullanıcı bu kullanıcıyı yönetebilir mi (seviye
// tavanı; değilse düğmeler ve hücre düzenleme kapalı, e-postası da PocketBase'den gelmez)
export type UserRow = {
	id: string;
	label: string;
	email: string;
	name: string;
	surname: string;
	role: string[];
	roleIds: string[];
	verified: boolean;
	created: string;
	manageable: boolean;
};

// Şifre alanları _ ile başlar: SvelteKit form değerleriyle istemciye geri göndermez (sunucuda password'e çevrilir)
const userFields = {
	...input.Email('email'),
	...input.Text('label', { max: 255 }),
	...input.Text('name', { required: false, max: 255 }),
	...input.Text('surname', { required: false, max: 255 }),
	...input.Relation('role', { collection: Collections.AclRoles, required: false, multiple: true }),
	...input.Bool('verified')
};
export const userCreateSchema = v.object({
	...userFields,
	...input.Password('_password'),
	...input.Password('_passwordConfirm')
});
// Güncellemede şifre boşsa değişmez
export const userUpdateSchema = v.object({
	...input.Hidden('id'),
	...userFields,
	...input.Password('_password', { required: false }),
	...input.Password('_passwordConfirm', { required: false })
});

export const deleteManySchema = v.object({ ids: v.pipe(v.array(v.pipe(v.string(), v.nonEmpty())), v.minLength(1), v.maxLength(1000)) });
