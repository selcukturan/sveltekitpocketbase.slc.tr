/// <reference path="../pb_data/types.d.ts" />
// Ayarlar › Kullanıcılar ve Roller: menü kaynakları, varsayılan izinler ve sys_users / acl_roles kuralları.
//
// Kurallar: yazma admin ve üstü (aktif rolü, seviyesi 300 ve üstü). Seviye tavanı (yetki yükseltmeye karşı):
// - "@request.auth.role.level >= role.level" (soru işaretsiz): işlemi yapanın TÜM rolleri hedefin TÜM rollerine eşit ya
//   da yüksek olmalı. Admin; developer'ı düzenleyemez, şifresini değiştiremez, silemez. Birden çok rolü olanda en düşük
//   rolü belirler (PocketBase'de "en yüksek rol" yok; güvenli yön). Rolü olmayan kullanıcı için koşul ayrıca yazılır
//   (role:length = 0), yoksa karşılaştırma boş kümede yanlış döner.
// - "@request.auth.role.level >= @request.body.role.level": verilen roller de tavanı aşamaz (role+ ile ekleme dahil).
// - manageRule: şifreyi eski şifre olmadan, e-postayı ve verified alanını doğrudan değiştirme (create ve update
//   kurallarına ek olarak çalışır). Aynı tavanla: admin kendinden yüksek kullanıcının şifresini değiştiremez.
// - acl_roles: oluşturulan ya da düzenlenen rolün seviyesi tavanı aşamaz.
// Sunucu (remote fonksiyonlar) aynı tavanı önceden denetler (anlaşılır hata) ve kendini kilitlemeye karşı ek kurallar
// uygular (kendini silme, kendi rollerini değiştirme…).

const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

const ADMIN = '@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300';
const TARGET = '(role:length = 0 || @request.auth.role.level >= role.level)';
const BODY_ROLES = '(@request.body.role:isset = false || @request.body.role:length = 0 || @request.auth.role.level >= @request.body.role.level)';

const RULES = {
	sys_users: {
		createRule: `// rol: aktif, admin ve üstü; verilen roller kendi seviyesini aşamaz.\n${ADMIN} &&\n${BODY_ROLES}`,
		updateRule: `// rol: aktif, admin ve üstü; hedefin ve verilen rollerin seviyesi kendi seviyesini aşamaz.\n${ADMIN} &&\n${TARGET} &&\n${BODY_ROLES}`,
		deleteRule: `// rol: aktif, admin ve üstü; hedefin seviyesi kendi seviyesini aşamaz.\n${ADMIN} &&\n${TARGET}`,
		manageRule: `// şifre, e-posta, verified: aktif, admin ve üstü; hedefin seviyesi kendi seviyesini aşamaz.\n${ADMIN} &&\n${TARGET}`
	},
	acl_roles: {
		createRule: `// rol: aktif, admin ve üstü; yeni rolün seviyesi kendi seviyesini aşamaz.\n${ADMIN} &&\n@request.auth.role.level >= @request.body.level`,
		updateRule: `// rol: aktif, admin ve üstü; rolün eski ve yeni seviyesi kendi seviyesini aşamaz.\n${ADMIN} &&\n@request.auth.role.level >= level &&\n(@request.body.level:isset = false || @request.auth.role.level >= @request.body.level)`,
		deleteRule: `// rol: aktif, admin ve üstü; rolün seviyesi kendi seviyesini aşamaz.\n${ADMIN} &&\n@request.auth.role.level >= level`
	}
};

// [key, parentKey, kind, label, href, sort, actions]
const P = 'file_symlink';
const EDIT = ['access', 'view', 'create', 'update', 'delete'];
const RESOURCES = [
	['settings.accounts', 'settings', 'group', 'Kullanıcılar ve Roller', '', 25, []],
	['settings.accounts.intro', 'settings.accounts', 'page', 'Giriş', '/app/settings/accounts', 10, ['access']],
	['settings.accounts.users', 'settings.accounts', 'page', 'Kullanıcılar', '/app/settings/accounts/users', 20, EDIT],
	['settings.accounts.roles', 'settings.accounts', 'page', 'Roller', '/app/settings/accounts/roles', 30, EDIT]
];
// Varsayılan izinler: Herkes erişir ve görür (demo; PocketBase kuralı gereği kullanıcı yalnızca kendini görür), yazma
// admin rollerine (seviye 300–499; 500 ve üstü zaten her şeye izinli).
const EVERYONE = ['access', 'view'];
const ADMINS = ['create', 'update', 'delete'];

migrate(
	(app) => {
		for (const [name, rules] of Object.entries(RULES)) {
			const col = app.findCollectionByNameOrId(name);
			for (const [rule, value] of Object.entries(rules)) col[rule] = value;
			app.save(col);
		}

		const resourcesCol = app.findCollectionByNameOrId('acl_resources');
		const permissionsCol = app.findCollectionByNameOrId('acl_permissions');
		const actions = {};
		for (const a of app.findAllRecords('acl_actions')) actions[a.get('key')] = a;
		const adminRoles = app.findAllRecords('acl_roles').filter((r) => r.get('level') >= 300 && r.get('level') < 500);
		const ids = { settings: app.findFirstRecordByData('acl_resources', 'key', 'settings').id };

		for (const [key, parentKey, kind, label, href, sort, keys] of RESOURCES) {
			const resource = new Record(resourcesCol, {
				key,
				label,
				search_label: normalize(label),
				kind,
				icon: href ? P : '',
				href,
				match: href ? 'exact' : '',
				sort,
				active: true,
				hidden: false,
				parent: ids[parentKey],
				actions: keys.map((k) => actions[k].id)
			});
			app.save(resource);
			ids[key] = resource.id;

			const allow = (actionKey, role) => {
				const permissionLabel = `${role ? role.get('label') : 'Herkes'} · ${label} · ${actions[actionKey].get('label')}`;
				app.save(
					new Record(permissionsCol, {
						resource: resource.id,
						action: actions[actionKey].id,
						role: role ? role.id : '',
						user: '',
						effect: 'allow',
						label: permissionLabel,
						search_label: normalize(permissionLabel)
					})
				);
			};
			for (const k of keys) {
				if (EVERYONE.includes(k)) allow(k);
				else if (ADMINS.includes(k)) for (const role of adminRoles) allow(k, role);
			}
		}
	},
	(app) => {
		// Kaynaklar silinince izinleri cascade ile gider; alt kaynaklar önce
		for (const [key] of [...RESOURCES].reverse()) {
			try {
				app.delete(app.findFirstRecordByData('acl_resources', 'key', key));
			} catch {
				// zaten silinmiş
			}
		}
		const ADMIN_OLD = '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300';
		const users = app.findCollectionByNameOrId('sys_users');
		users.createRule = '// rol: aktif, superadmin ve üstü roller.\nid = @request.auth.id && \n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 400';
		users.updateRule = '// rol: aktif, admin ve üstü roller.\nid = @request.auth.id && \n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300';
		users.deleteRule = '// rol: aktif, superadmin ve üstü roller.\nid = @request.auth.id && \n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 400';
		users.manageRule = null;
		app.save(users);
		const roles = app.findCollectionByNameOrId('acl_roles');
		roles.createRule = ADMIN_OLD;
		roles.updateRule = ADMIN_OLD;
		roles.deleteRule = ADMIN_OLD;
		app.save(roles);
	}
);
