import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { DemoCrudSelectOptionalSingleOptions } from '#lib/types/pocketbase-types.js';

// Sayfa içi basit form: Basit CRUD'un koleksiyonuna (demo_crud) birkaç alanla kayıt
export const recordSchema = v.object({
	...input.Text('text_required', { min: 3 }),
	...input.Email('email_optional', { required: false }),
	...input.Number('number_optional', { required: false }),
	...input.Select('select_optional_single', { required: false, values: Object.values(DemoCrudSelectOptionalSingleOptions) }),
	...input.Date('date_optional', { required: false }),
	...input.Bool('bool_optional'),
	...input.Textarea('textarea_optional', { required: false })
});
export type RecordSchemaType = v.InferOutput<typeof recordSchema>;
