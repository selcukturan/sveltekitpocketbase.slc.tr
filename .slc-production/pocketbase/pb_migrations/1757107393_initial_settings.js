/// <reference path="../pb_data/types.d.ts" />
/**
 * Ayarlar:
 * - PocketBase: Batch API açık (toplu silme, yapıştırma, demo verisi tek transaction'da; src/lib/server/pb-helpers.ts
 *   sendInBatches). maxRequests, BATCH_SIZE ile aynı olmalı (50). Bu ayar şemada değil pb_data'da durur; snapshot almaz.
 * - Uygulama (Ayarlar → Sistem → Uygulama): sys_settings tek kayıt, sabit id. Oluşturma ve silme kuralı kapalı;
 *   uygulama getOne(SETTINGS_ID) ile okur (src/lib/server/settings.ts). Varsayılan dil İngilizce: kullanıcının dil
 *   tercihi (slc_lang çerezi) bunu ezer. Bu koleksiyona gizli bilgi konmaz (herkes okuyabilir: ad ve logo oturumsuz).
 */
const SETTINGS_ID = 'appsettings0001';
const BATCH_SIZE = 50;

migrate(
	(app) => {
		const settings = app.settings();
		settings.batch.enabled = true;
		settings.batch.maxRequests = BATCH_SIZE;
		app.save(settings);

		const record = new Record(app.findCollectionByNameOrId('sys_settings'), {
			id: SETTINGS_ID,
			application_name: '',
			default_language: 'en',
			default_theme: 'system',
			maintenance_mode: false,
			maintenance_message: ''
		});
		app.save(record);
		console.log('initial settings created.');
	},
	(app) => {
		const settings = app.settings();
		settings.batch.enabled = false;
		app.save(settings);
		try {
			app.delete(app.findRecordById('sys_settings', SETTINGS_ID));
		} catch {
			// zaten silinmiş
		}
	}
);
