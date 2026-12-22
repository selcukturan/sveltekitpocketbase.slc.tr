/// <reference path="../pb_data/types.d.ts" />
/**
 * acl_roles okuma kuralı: her aktif kullanıcı kendi rollerini de okur.
 * Etkin izin, kullanıcının kendi oturumuyla okunan rollerinden hesaplanır (src/lib/server/acl.ts, expand: 'role'). Eski kural
 * yalnızca seviyesi 0 ya da 300 ve üstü olanlara izin verdiği için diğer rollere verilen izinler uygulanmıyordu.
 * Kural bütün olarak yazılır: acl_roles list/view kuralını elle değiştirdiyseniz kendi koşullarınızı sonradan yeniden ekleyin.
 */
const OLD_RULE =
	'// rol: aktif, demo rolü, admin ve üstü roller.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(\n  @request.auth.role.level ?= 0 ||\n  @request.auth.role.level ?>= 300\n)';
const NEW_RULE =
	'// rol: aktif; kendi rolleri; demo rolü (0), admin ve üstü roller hepsini.\n@request.auth.id != "" &&\n@request.auth.role.status ?= "active" &&\n(\n  id ?= @request.auth.role.id ||\n  @request.auth.role.level ?= 0 ||\n  @request.auth.role.level ?>= 300\n)';

const setReadRule = (app, rule) => {
	const roles = app.findCollectionByNameOrId('acl_roles');
	roles.listRule = rule;
	roles.viewRule = rule;
	app.save(roles);
};

migrate(
	(app) => setReadRule(app, NEW_RULE),
	(app) => setReadRule(app, OLD_RULE)
);
