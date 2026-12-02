/// <reference path="../pb_data/types.d.ts" />
/**
 * Yetki ekranları ayrı bir grupta: Ayarlar → Yetkiler (settings.acl) → Giriş, İzinler, Kaynaklar, İşlemler.
 * - settings.system.permissions → settings.acl.permissions ("İzinler"), settings.system.resources → settings.acl.resources:
 *   kayıtlar taşınır (id aynı), verilmiş izinler korunur.
 * - settings.acl.actions (yeni; önceden Kaynaklar sayfasının alt tablosuydu): işlemleri ve izinleri Kaynaklar'dan kopyalanır
 *   (kim işlem düzenleyebiliyorsa düzenlemeye devam eder).
 * - settings.acl.intro: grubun bölüm dizini; izinleri settings.system.intro'dan kopyalanır.
 * Zaten varsa atlanır.
 */
const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

const find = (app, key) => {
	try {
		return app.findFirstRecordByData('acl_resources', 'key', key);
	} catch {
		return null;
	}
};

// İzin satırının etiketi ilişkilerden: "Özne · Kaynak · İşlem" (pb_hooks/utils.js applyLabels ile aynı)
const labelOf = (app, collection, id) => {
	if (!id) return '';
	try {
		return app.findRecordById(collection, id).getString('label');
	} catch {
		return '';
	}
};
const relabel = (app, permission) => {
	const subject = labelOf(app, 'acl_roles', permission.getString('role')) || labelOf(app, 'sys_users', permission.getString('user')) || 'Herkes';
	const label = [subject, labelOf(app, 'acl_resources', permission.getString('resource')), labelOf(app, 'acl_actions', permission.getString('action'))].join(' · ');
	permission.set('label', label);
	permission.set('search_label', normalize(label));
	app.save(permission);
};
const permissionsOf = (app, resource) => app.findAllRecords('acl_permissions', $dbx.hashExp({ resource: resource.id }));

// Yeni kaynak; izinleri `copyFrom` kaynağından kopyalanır
const create = (app, fields, copyFrom) => {
	const record = new Record(app.findCollectionByNameOrId('acl_resources'), {
		search_label: normalize(fields.label),
		match: fields.href ? 'exact' : '',
		active: true,
		hidden: false,
		...fields
	});
	app.save(record);
	if (copyFrom) {
		const col = app.findCollectionByNameOrId('acl_permissions');
		for (const p of permissionsOf(app, copyFrom)) {
			const copy = new Record(col, {
				resource: record.id,
				action: p.getString('action'),
				role: p.getString('role'),
				user: p.getString('user'),
				effect: p.getString('effect')
			});
			relabel(app, copy);
		}
	}
	return record;
};

// Taşıma: anahtar, ad, adres, üst kaynak, sıra; izin etiketleri yeni adla
const move = (app, record, fields) => {
	for (const [k, v] of Object.entries(fields)) record.set(k, v);
	record.set('search_label', normalize(record.getString('label')));
	app.save(record);
	for (const p of permissionsOf(app, record)) relabel(app, p);
};

migrate(
	(app) => {
		if (find(app, 'settings.acl')) return; // zaten var
		const settings = find(app, 'settings');
		const systemIntro = find(app, 'settings.system.intro');
		const permissions = find(app, 'settings.system.permissions');
		const resources = find(app, 'settings.system.resources');
		if (!settings || !permissions || !resources) return;

		const group = create(app, { key: 'settings.acl', label: 'Yetkiler', kind: 'group', icon: '', href: '', sort: 30, parent: settings.id, actions: [] });
		create(
			app,
			{
				key: 'settings.acl.intro',
				label: 'Giriş',
				kind: 'page',
				icon: 'file_symlink',
				href: '/app/settings/acl',
				sort: 10,
				parent: group.id,
				actions: systemIntro ? systemIntro.getStringSlice('actions') : [app.findFirstRecordByData('acl_actions', 'key', 'access').id]
			},
			systemIntro
		);
		move(app, permissions, { key: 'settings.acl.permissions', label: 'İzinler', href: '/app/settings/acl/permissions', parent: group.id, sort: 20 });
		move(app, resources, { key: 'settings.acl.resources', href: '/app/settings/acl/resources', parent: group.id, sort: 30 });
		create(
			app,
			{
				key: 'settings.acl.actions',
				label: 'İşlemler',
				kind: 'page',
				icon: 'file_symlink',
				href: '/app/settings/acl/actions',
				sort: 40,
				parent: group.id,
				actions: resources.getStringSlice('actions')
			},
			resources
		);
	},
	(app) => {
		const system = find(app, 'settings.system');
		const permissions = find(app, 'settings.acl.permissions');
		const resources = find(app, 'settings.acl.resources');
		if (system && permissions)
			move(app, permissions, { key: 'settings.system.permissions', label: 'Yetkiler', href: '/app/settings/system/permissions', parent: system.id, sort: 30 });
		if (system && resources) move(app, resources, { key: 'settings.system.resources', href: '/app/settings/system/resources', parent: system.id, sort: 40 });
		for (const key of ['settings.acl.actions', 'settings.acl.intro', 'settings.acl']) {
			const record = find(app, key);
			if (record) app.delete(record); // izinleri cascade ile silinir
		}
	}
);
