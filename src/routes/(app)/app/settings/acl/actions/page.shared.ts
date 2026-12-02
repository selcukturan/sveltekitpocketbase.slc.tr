import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { defineTable } from '#lib/components/ui/datatable/utils/table.js'; // saf: sunucuda da kullanılır

// İşlem düzenleme ekranının istemci ve sunucuda ortak tanımları. Anahtar değişmez; `access` silinemez; bir kaynakta
// kullanılan işlem silinemez.
export const ACTIONS = defineTable({
	defaultSort: '',
	perPage: 1000,
	columns: {
		label: { label: 'acl_res_label', width: 'minmax(160px,2fr)', edit: v.pipe(v.string(), v.trim(), v.nonEmpty('err_required')) },
		key: { label: 'acl_res_key', width: 'minmax(120px,1fr)' },
		sort: { label: 'acl_res_sort', type: 'number', width: '80px', edit: v.nullable(v.pipe(v.number(), v.integer())) },
		used: { label: 'acl_act_used', type: 'number', width: '90px' }
	}
});
export type ActionRow = { id: string; key: string; label: string; sort: number; used: number };
export const actionCreateSchema = v.object({
	...input.Text('key', { max: 50 }),
	...input.Text('label', { max: 200 }),
	...input.Number('sort', { required: false, onlyInt: true })
});

export const deleteManySchema = v.object({ ids: v.pipe(v.array(v.pipe(v.string(), v.nonEmpty())), v.minLength(1), v.maxLength(1000)) });
