/// <reference path="../pb_data/types.d.ts" />
// Bildirim gönderen ve etiketi artık hook'ta oturumdaki kullanıcıdan yazılır (pb_hooks/main.pb.js →
// onRecordCreateRequest 'sys_notification'). İstemcinin from ve from_label göndermesi gerekmez; kuraldaki eşitlik
// şartları kalkar (gönderilen değer zaten yok sayılıyor).

const SENDER = '@request.body.from = @request.auth.id &&\n@request.body.from_label = @request.auth.label &&\n';
const OLD_COMMENT = '// Kendi adına gönderir; herkese duyuru (to boş). admin ve üstü (level >= 300)';
const NEW_COMMENT = "// Gönderen ve etiketi hook'ta oturumdaki kullanıcıdan yazılır (main.pb.js); herkese duyuru (to boş): admin ve üstü (level >= 300)";

migrate(
	(app) => {
		const collection = app.findCollectionByNameOrId('sys_notification');
		const rule = collection.createRule ?? '';
		if (!rule.includes(SENDER)) throw new Error('sys_notification createRule beklenen biçimde değil: ' + rule);
		collection.createRule = rule.replace(SENDER, '').replace(OLD_COMMENT, NEW_COMMENT);
		app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('sys_notification');
		collection.createRule = (collection.createRule ?? '')
			.replace(NEW_COMMENT, OLD_COMMENT)
			.replace('@request.auth.role.status ?= "active" &&\n', '@request.auth.role.status ?= "active" &&\n' + SENDER);
		app.save(collection);
	}
);
