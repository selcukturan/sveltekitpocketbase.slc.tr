/// <reference path="../pb_data/types.d.ts" />
/**
 * Geliştirme → Bileşenler → Drawer Form: form girdilerinin drawer'daki davranışını gösteren test sayfası.
 * Başlangıç kaynaklarıyla aynı kurallar (1757107394_initial_acl.js): yalnızca 'access' işlemi, Herkes izinli.
 * Üst kayıt ('developments.components') yoksa (kaldırılmışsa) hiçbir şey eklenmez.
 */
const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

// [key, parentKey, kind, label, icon, href, sort] (initial_acl ile aynı biçim; testler bu listeyi okur)
const RESOURCES = [
	['developments.components.drawer_form', 'developments.components', 'page', 'Drawer Form', 'file_symlink', '/app/developments/components/drawer-form', 95]
];

migrate(
	(app) => {
		const resourcesCol = app.findCollectionByNameOrId('acl_resources');
		const permissionsCol = app.findCollectionByNameOrId('acl_permissions');
		const access = app.findFirstRecordByData('acl_actions', 'key', 'access');

		for (const [key, parentKey, kind, label, icon, href, sort] of RESOURCES) {
			let parent;
			try {
				parent = app.findFirstRecordByData('acl_resources', 'key', parentKey);
			} catch {
				continue;
			}
			const resource = new Record(resourcesCol, {
				key,
				label,
				search_label: normalize(label),
				kind,
				icon,
				href,
				match: 'exact',
				sort,
				active: true,
				hidden: false,
				parent: parent.id,
				actions: [access.id]
			});
			app.save(resource);

			const permissionLabel = `Herkes · ${label} · ${access.get('label')}`;
			app.save(
				new Record(permissionsCol, {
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
		// İzinleri kaynakla birlikte silinir (cascade)
		for (const [key] of RESOURCES) {
			try {
				app.delete(app.findFirstRecordByData('acl_resources', 'key', key));
			} catch {
				// zaten silinmiş
			}
		}
	}
);
