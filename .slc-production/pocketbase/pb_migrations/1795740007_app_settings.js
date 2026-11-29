/// <reference path="../pb_data/types.d.ts" />
/**
 * Uygulama ayarları (Ayarlar → Sistem → Uygulama; docs/d02_layout "Uygulama ayarları"):
 * - sys_settings tek kayıt, sabit id (SETTINGS_ID): oluşturma ve silme kuralı kapalı, uygulama getOne(id) ile okur.
 *   Önceki kayıt (rastgele id) varsa değerleri sabit id'li kayda taşınır, eski kayıt silinir.
 * - Yeni alanlar: logo, varsayılan dil ve tema (kullanıcının tarayıcıda tercihi yoksa), bakım modu ve mesajı.
 * - viewRule herkese açık: ad ve logo giriş/tanıtım sayfasında oturumsuz gösterilir. Bu koleksiyona gizli bilgi konmaz
 *   (gizli değerler ortam değişkenlerinde). listRule kapalı (tek kayıt id ile okunur). updateRule değişmez: aktif rol;
 *   asıl denetim uygulamada (requirePermission settings.system.application update).
 */
const SETTINGS_ID = 'appsettings0001';
const VIEW_OLD = '// rol: aktif, tüm roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active"';

const FIELDS = [
	new FileField({
		name: 'logo',
		maxSelect: 1,
		maxSize: 1048576,
		mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'],
		protected: false
	}),
	new SelectField({ name: 'default_language', maxSelect: 1, values: ['tr', 'en'] }),
	new SelectField({ name: 'default_theme', maxSelect: 1, values: ['system', 'light', 'dark'] }),
	new BoolField({ name: 'maintenance_mode' }),
	new TextField({ name: 'maintenance_message', max: 300 })
];

migrate(
	(app) => {
		const collection = app.findCollectionByNameOrId('sys_settings');
		for (const field of FIELDS) collection.fields.add(field);
		const name = collection.fields.getByName('application_name');
		name.max = 100;
		collection.viewRule = '';
		collection.listRule = null;
		collection.createRule = null;
		collection.deleteRule = null;
		app.save(collection);

		// Tek kayıt, sabit id: varsa eski kaydın değerleri taşınır
		const existing = app.findAllRecords('sys_settings');
		if (!existing.some((r) => r.id === SETTINGS_ID)) {
			const old = existing[0];
			const record = new Record(collection, {
				id: SETTINGS_ID,
				application_name: old ? old.get('application_name') : '',
				default_language: 'tr',
				default_theme: 'system',
				maintenance_mode: false,
				maintenance_message: ''
			});
			app.save(record);
		}
		for (const record of app.findAllRecords('sys_settings')) {
			if (record.id !== SETTINGS_ID) app.delete(record);
		}
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('sys_settings');
		for (const field of FIELDS) collection.fields.removeByName(field.name);
		collection.viewRule = VIEW_OLD;
		collection.listRule = VIEW_OLD;
		app.save(collection);
	}
);
