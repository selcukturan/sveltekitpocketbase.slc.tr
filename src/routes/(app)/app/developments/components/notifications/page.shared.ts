import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { SysNotificationTypeOptions } from '#lib/types/pocketbase-types.js';

// Kendine bildirim gönderme (bildirim sistemini denemek için): başlık, metin, tür
export const sendSchema = v.object({
	...input.Text('title', { max: 100 }),
	...input.Textarea('message', { maxSize: 2000 }),
	...input.Select('type', { values: Object.values(SysNotificationTypeOptions) })
});
export type SendSchemaType = v.InferOutput<typeof sendSchema>;

// Demo kullanıcısı: yalnızca tür; başlık ve metni sunucu üretir (page.remote.ts → sendDemo)
export const demoSendSchema = v.object({
	...input.Select('type', { values: Object.values(SysNotificationTypeOptions) })
});
