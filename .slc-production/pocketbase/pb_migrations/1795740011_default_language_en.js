/// <reference path="../pb_data/types.d.ts" />

// Uygulamanın varsayılan dili İngilizce (sys_settings.default_language). Kullanıcının tarayıcıdaki dil tercihi
// bunu ezer; ayarlar ekranından (Ayarlar → Sistem → Uygulama) değiştirilebilir. Kodda yedek değer de 'en'
// (src/lib/server/settings.ts, src/lib/app/localization/localization.svelte.ts).
const SETTINGS_ID = 'appsettings0001';

migrate(
	(app) => {
		const record = app.findRecordById('sys_settings', SETTINGS_ID);
		record.set('default_language', 'en');
		app.save(record);
	},
	(app) => {
		const record = app.findRecordById('sys_settings', SETTINGS_ID);
		record.set('default_language', 'tr');
		app.save(record);
	}
);
