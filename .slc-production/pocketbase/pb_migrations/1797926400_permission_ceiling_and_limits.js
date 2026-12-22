/// <reference path="../pb_data/types.d.ts" />
/**
 * - acl_permissions yazma kuralları: seviye tavanı. Kimse kendi seviyesinden yüksek bir rolün ya da kullanıcının izin satırını
 *   oluşturamaz, değiştiremez, silemez (sys_users ve acl_roles ile aynı kalıp; d02 → Seviye tavanı). Satırın öznesi (rol,
 *   kullanıcı) sonradan değişmez. Herkes satırlarında tavan yok.
 * - sys_settings güncelleme: admin ve üstü (önceden her aktif rol).
 * - sys_notification: read_by 100 ve remove_by 10 kişiyle sınırlıydı; herkese giden bildirimi sonrakiler okundu yapamıyor,
 *   kaldıramıyordu.
 * Kurallar bütün olarak yazılır: elle değiştirdiyseniz kendi koşullarınızı sonradan yeniden ekleyin.
 */
const ACTIVE = '@request.auth.id != "" &&\n@request.auth.role.status ?= "active"';
const ADMIN = `// rol: aktif, admin ve üstü roller.\n${ACTIVE} &&\n@request.auth.role.level ?>= 300`;
const CEILING =
	`// rol: aktif, admin ve üstü; satırın rolünün ya da kullanıcısının seviyesi kendi seviyesini aşamaz.\n${ACTIVE} &&\n@request.auth.role.level ?>= 300 &&\n` +
	'(role = "" || @request.auth.role.level >= role.level) &&\n(user = "" || user.role:length = 0 || @request.auth.role.level >= user.role.level)';
const SAME_SUBJECT = '@request.body.role:changed = false &&\n@request.body.user:changed = false';
const ANY_ROLE = `// rol: aktif, tüm roller.\n${ACTIVE}`;

const apply = (app, { create, update, settings, readBy, removeBy }) => {
	const permissions = app.findCollectionByNameOrId('acl_permissions');
	permissions.createRule = create;
	permissions.updateRule = update;
	permissions.deleteRule = create;
	app.save(permissions);

	const appSettings = app.findCollectionByNameOrId('sys_settings');
	appSettings.updateRule = settings;
	app.save(appSettings);

	const notifications = app.findCollectionByNameOrId('sys_notification');
	notifications.fields.getByName('read_by').maxSelect = readBy;
	notifications.fields.getByName('remove_by').maxSelect = removeBy;
	app.save(notifications);
};

migrate(
	(app) => apply(app, { create: CEILING, update: `${CEILING} &&\n${SAME_SUBJECT}`, settings: ADMIN, readBy: 100000, removeBy: 100000 }),
	(app) => apply(app, { create: ADMIN, update: ADMIN, settings: ANY_ROLE, readBy: 100, removeBy: 10 })
);
