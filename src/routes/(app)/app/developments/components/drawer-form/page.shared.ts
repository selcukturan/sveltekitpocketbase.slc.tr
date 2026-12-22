import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { DEMO_FILE } from '#lib/app/demo-data.js';
import { Collections } from '#lib/types/pocketbase-types.js';

// Drawer Form test sayfası: her form girdisinden bir tane, iki kez (hepsi isteğe bağlı / hepsi gerekli).
// Form sunucuya gider ve doğrulanır ama hiçbir yere yazılmaz (bkz. page.remote.ts).
export const SELECT_VALUES = ['elma', 'armut', 'kiraz'] as const;

const entries = (required: boolean) => ({
	...input.Text('text', { required }),
	...input.Email('email', { required }),
	...input.Url('url', { required }),
	...input.Password('_password', { required }),
	...input.Number('number', { required }),
	...input.Textarea('textarea', { required }),
	...input.Date('date', { required }),
	...input.Datetime('datetime', { required }),
	...input.Bool('bool', { required }),
	...input.Select('select_single', { required, values: SELECT_VALUES }),
	...input.Select('select_multiple', { required, multiple: true, values: SELECT_VALUES }),
	...input.Relation('relation_single', { required, collection: Collections.DemoRelationInputSingle }),
	...input.Relation('relation_multiple', { required, multiple: true, collection: Collections.DemoRelationInputMultiple }),
	...input.File('file_single', { required, ...DEMO_FILE }),
	...input.File('file_multiple', { required, multiple: true, ...DEMO_FILE })
});

export const optionalSchema = v.object(entries(false));
export const requiredSchema = v.object(entries(true));
