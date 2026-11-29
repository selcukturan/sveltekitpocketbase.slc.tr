import * as v from 'valibot';
import * as input from '#lib/app/schemas/inputs/index.js';
import { SysSettingsDefaultLanguageOptions, SysSettingsDefaultThemeOptions } from '#lib/types/pocketbase-types.js';

// Uygulama ayarları (sys_settings, tek kayıt; src/lib/server/settings.ts). Alanlar PocketBase şemasıyla aynı sınırlarda.
export const settingsFormSchema = v.object({
	...input.Text('application_name', { required: false, max: 100 }),
	...input.File('logo', { required: false, multiple: false, maxSize: 1048576, mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'] }),
	...input.Select('default_language', { values: Object.values(SysSettingsDefaultLanguageOptions) }),
	...input.Select('default_theme', { values: Object.values(SysSettingsDefaultThemeOptions) }),
	...input.Bool('maintenance_mode'),
	...input.Text('maintenance_message', { required: false, max: 300 })
});
export type SettingsFormSchemaType = v.InferOutput<typeof settingsFormSchema>;
