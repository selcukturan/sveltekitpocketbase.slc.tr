/// <reference path="../pb_data/types.d.ts" />
// Bildirim etiketi (from_label) artık kayıt hook'unda gönderenden (from) yazılır (pb_hooks/utils.js → applyLabels).
// İstemcinin from_label göndermesi gerekmez; kuraldaki from_label eşitlik şartı kalkar. Gönderenin oturumdaki kullanıcı
// olması (@request.body.from = @request.auth.id) kuralda kalır: başkası adına bildirim gönderilemez.

const LABEL = '@request.body.from_label = @request.auth.label &&\n';
const OLD_COMMENT = '// Kendi adına gönderir; herkese duyuru (to boş). admin ve üstü (level >= 300)';
const NEW_COMMENT = "// Kendi adına gönderir (from_label hook'ta from'dan yazılır); herkese duyuru (to boş): admin ve üstü (level >= 300)";

migrate(
	(app) => {
		const collection = app.findCollectionByNameOrId('sys_notification');
		const rule = collection.createRule ?? '';
		if (!rule.includes(LABEL)) throw new Error('sys_notification createRule beklenen biçimde değil: ' + rule);
		collection.createRule = rule.replace(LABEL, '').replace(OLD_COMMENT, NEW_COMMENT);
		app.save(collection);
	},
	(app) => {
		const collection = app.findCollectionByNameOrId('sys_notification');
		collection.createRule = (collection.createRule ?? '')
			.replace(NEW_COMMENT, OLD_COMMENT)
			.replace('@request.body.from = @request.auth.id &&\n', '@request.body.from = @request.auth.id &&\n' + LABEL);
		app.save(collection);
	}
);
