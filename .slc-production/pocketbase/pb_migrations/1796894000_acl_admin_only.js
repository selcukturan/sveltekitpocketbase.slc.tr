/// <reference path="../pb_data/types.d.ts" />
// Varsayılan izinlerde iki daraltma (demo kullanıcısı bunları yapamasın):
// - Bildirimler: tümünü kaldır (app.notifications.remove_all): Herkes satırı silinir. Seviyesi 500 ve üstü roller (system,
//   developer) her şeye izinli olduğu için yalnızca onlar kullanır.
// - Ayarlar › Sistem › Uygulama güncelleme (settings.system.application · update): Herkes satırı silinir, admin
//   rollerine (seviye 300–499) verilir. Erişme ve görme Herkes'te kalır.

const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

const findEveryone = (app, resourceKey, actionKey) => {
	const resource = app.findFirstRecordByData('acl_resources', 'key', resourceKey);
	const action = app.findFirstRecordByData('acl_actions', 'key', actionKey);
	const rows = app.findRecordsByFilter('acl_permissions', 'resource = {:r} && action = {:a} && role = "" && user = ""', '', 0, 0, {
		r: resource.id,
		a: action.id
	});
	return { resource, action, rows };
};

const allow = (app, resource, action, role) => {
	const label = `${role ? role.get('label') : 'Herkes'} · ${resource.get('label')} · ${action.get('label')}`;
	app.save(
		new Record(app.findCollectionByNameOrId('acl_permissions'), {
			resource: resource.id,
			action: action.id,
			role: role ? role.id : '',
			user: '',
			effect: 'allow',
			label,
			search_label: normalize(label)
		})
	);
};

const adminRoles = (app) => app.findAllRecords('acl_roles').filter((r) => r.get('level') >= 300 && r.get('level') < 500);

migrate(
	(app) => {
		for (const row of findEveryone(app, 'app.notifications.remove_all', 'access').rows) app.delete(row);

		const { resource, action, rows } = findEveryone(app, 'settings.system.application', 'update');
		for (const row of rows) app.delete(row);
		for (const role of adminRoles(app)) {
			const exists = app.findRecordsByFilter('acl_permissions', 'resource = {:r} && action = {:a} && role = {:role}', '', 1, 0, {
				r: resource.id,
				a: action.id,
				role: role.id
			});
			if (exists.length === 0) allow(app, resource, action, role);
		}
	},
	(app) => {
		const removeAll = findEveryone(app, 'app.notifications.remove_all', 'access');
		if (removeAll.rows.length === 0) allow(app, removeAll.resource, removeAll.action);

		const { resource, action, rows } = findEveryone(app, 'settings.system.application', 'update');
		for (const role of adminRoles(app)) {
			const own = app.findRecordsByFilter('acl_permissions', 'resource = {:r} && action = {:a} && role = {:role}', '', 0, 0, {
				r: resource.id,
				a: action.id,
				role: role.id
			});
			for (const row of own) app.delete(row);
		}
		if (rows.length === 0) allow(app, resource, action);
	}
);
