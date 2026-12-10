/// <reference path="../pb_data/types.d.ts" />
// acl_roles: "order" alanı "level" oldu, değerler 10 katı (demo 0, user 100, superuser 200, admin 300, superadmin 400,
// system 500, developer 600; aralara yeni rol sığar). Kurallarda rol adları sayılmaz, seviye karşılaştırılır:
// "admin ve üstü" = @request.auth.role.level ?>= 300.
// - Tüm koleksiyonlarda "role.order <op> N" geçen kurallar "role.level <op> N*10" olur (deneme koleksiyonları dahil).
// - Rolleri adıyla sayan eski kural (@collection.acl_roles.type ?= "admin" || …) sys_settings ve acl_* koleksiyonlarında
//   standart "admin ve üstü" kuralıyla değişir. acl_permissions okuma: pasif roldeki kullanıcı kendi satırlarını da görmez.
// Sıra önemli: PocketBase kuralı kaydederken alanın var olduğunu denetler. Önce acl_roles kuralları boşaltılıp alan
// yeniden adlandırılır, sonra kurallar yeni adla yazılır.

const RULES = ['listRule', 'viewRule', 'createRule', 'updateRule', 'deleteRule'];

const OLD_ADMIN =
	'@request.auth.id != "" && @collection.acl_roles.id ?= @request.auth.role.id && @collection.acl_roles.status ?= "active" && (@collection.acl_roles.type ?= "admin" || @collection.acl_roles.type ?= "superadmin" || @collection.acl_roles.type ?= "system" || @collection.acl_roles.type ?= "developer")';
const OLD_PERMISSIONS_READ = '@request.auth.id != "" && (user = @request.auth.id || (user = "" && (role = "" || role ?= @request.auth.role.id)) || (' + OLD_ADMIN + '))';

const ADMIN_WRITE = '// rol: aktif, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n@request.auth.role.level ?>= 300';
const PERMISSIONS_READ =
	'// rol: aktif; kendi satırları, rolünün satırları ve Herkes satırları; admin ve üstü roller hepsini.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(\n  user = @request.auth.id ||\n  (user = "" && (role = "" || role ?= @request.auth.role.id)) ||\n  @request.auth.role.level ?>= 300\n)';

// koleksiyon -> [kural, yeni metin, eski metin]
const ACL_RULES = {
	sys_settings: [
		['createRule', ADMIN_WRITE, OLD_ADMIN],
		['deleteRule', ADMIN_WRITE, OLD_ADMIN]
	],
	acl_actions: [
		['createRule', ADMIN_WRITE, OLD_ADMIN],
		['updateRule', ADMIN_WRITE, OLD_ADMIN],
		['deleteRule', ADMIN_WRITE, OLD_ADMIN]
	],
	acl_resources: [
		['createRule', ADMIN_WRITE, OLD_ADMIN],
		['updateRule', ADMIN_WRITE, OLD_ADMIN],
		['deleteRule', ADMIN_WRITE, OLD_ADMIN]
	],
	acl_permissions: [
		['listRule', PERMISSIONS_READ, OLD_PERMISSIONS_READ],
		['viewRule', PERMISSIONS_READ, OLD_PERMISSIONS_READ],
		['createRule', ADMIN_WRITE, OLD_ADMIN],
		['updateRule', ADMIN_WRITE, OLD_ADMIN],
		['deleteRule', ADMIN_WRITE, OLD_ADMIN]
	]
};

// "role.<from> <op> N" -> "role.<to> <op> N*factor"; yorumdaki eski not da düzelir.
function rewrite(rule, from, to, factor) {
	if (!rule) return rule;
	const re = new RegExp('role\\.' + from + '(\\s*\\??(?:>=|<=|!=|=|>|<)\\s*)(\\d+)', 'g');
	return rule
		.replace(re, (_, op, n) => 'role.' + to + op + Math.round(Number(n) * factor))
		.replace(from === 'order' ? '(order >= 3)' : '(level >= 300)', from === 'order' ? '(level >= 300)' : '(order >= 30)');
}

function run(app, up) {
	const [from, to, factor] = up ? ['order', 'level', 10] : ['level', 'order', 0.1];

	// 1) acl_roles: kuralları sakla ve boşalt, alanı yeniden adlandır, değerleri ölçekle
	const roles = app.findCollectionByNameOrId('acl_roles');
	const savedRoleRules = {};
	for (const r of RULES) {
		savedRoleRules[r] = roles[r];
		roles[r] = null;
	}
	roles.fields.getByName(from).name = to;
	app.save(roles);
	app
		.db()
		.newQuery(up ? 'UPDATE acl_roles SET level = level * 10' : 'UPDATE acl_roles SET "order" = "order" / 10')
		.execute();

	// 2) tüm koleksiyonların kuralları
	for (const col of app.findAllCollections()) {
		const isRoles = col.name === 'acl_roles';
		let changed = isRoles;
		for (const r of RULES) {
			const current = isRoles ? savedRoleRules[r] : col[r];
			const next = rewrite(current, from, to, factor);
			if (next !== current) changed = true;
			col[r] = next;
		}
		for (const [r, newRule, oldRule] of ACL_RULES[col.name] || []) {
			col[r] = up ? newRule : oldRule;
			changed = true;
		}
		if (changed) app.save(col);
	}
}

migrate(
	(app) => run(app, true),
	(app) => run(app, false)
);
