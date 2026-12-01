/// <reference path="../pb_data/types.d.ts" />
/**
 * Yeni uygulama özellikleri (acl_resources kind: feature; menüde görünmez, yetki ekranında "özellik"):
 * - app.refresh: üst çubuktaki Yenile düğmesi
 * - app.notifications.remove_all: bildirim panelindeki "Tümünü kaldır" (sunucuda da denetlenir)
 * Herkes → erişim → allow (bugünkü davranış; diğer özellikler gibi). Zaten varsa atlanır.
 */
const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

// [key, label, sort]
const FEATURES = [
	['app.notifications.remove_all', 'Bildirimler: tümünü kaldır', 915],
	['app.refresh', 'Yenile', 920]
];

migrate(
	(app) => {
		const access = app.findFirstRecordByData('acl_actions', 'key', 'access');
		for (const [key, label, sort] of FEATURES) {
			try {
				app.findFirstRecordByData('acl_resources', 'key', key);
				continue; // zaten var
			} catch {
				// yok: eklenir
			}
			const resource = new Record(app.findCollectionByNameOrId('acl_resources'), {
				key,
				label,
				search_label: normalize(label),
				kind: 'feature',
				icon: '',
				href: '',
				match: '',
				sort,
				active: true,
				hidden: false,
				parent: '',
				actions: [access.id]
			});
			app.save(resource);
			const permissionLabel = `Herkes · ${label} · ${access.get('label')}`;
			app.save(
				new Record(app.findCollectionByNameOrId('acl_permissions'), {
					resource: resource.id,
					action: access.id,
					role: '',
					user: '',
					effect: 'allow',
					label: permissionLabel,
					search_label: normalize(permissionLabel)
				})
			);
		}
	},
	(app) => {
		for (const [key] of FEATURES) {
			try {
				app.delete(app.findFirstRecordByData('acl_resources', 'key', key)); // izinleri cascade ile silinir
			} catch {
				// zaten silinmiş
			}
		}
	}
);
