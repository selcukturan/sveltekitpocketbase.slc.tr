// PocketBase hook yardımcıları. Hook işleyicileri ayrı kapsamda çalıştığı için her işleyici bunu require ile alır:
// const utils = require(`${__hooks}/utils.js`);

/**
 * Türkçe arama için normalize (src/lib/utils/common.ts → normalizeStringForTurkishSearch ile AYNI sonucu vermeli;
 * tests/e2e/search-label.spec.ts iki kopyayı karşılaştırır).
 * Aksanlar ayrılıp silinir (ş→s, ö→o, İ→I), küçük harfe çevrilir, sonda ı→i. Sonda ı→i yapıldığı için küçük harfe
 * çevirmenin Türkçe yerel ayarla yapılıp yapılmaması sonucu değiştirmez (hook ortamında yerel ayar yok).
 */
function normalizeSearch(value) {
	return String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');
}

const hasField = (record, name) => !!record.collection().fields.getByName(name);

// İlişkili kaydın label'ı (bulunamazsa boş); fallback: label boşsa kullanılacak alan (ör. sys_users → email)
function labelOf(app, collection, id, fallback) {
	if (!id) return '';
	try {
		const record = app.findRecordById(collection, id);
		return record.getString('label') || (fallback ? record.getString(fallback) : '');
	} catch {
		return '';
	}
}

/**
 * Kayıt kaydedilmeden önce: label'dan search_label (label ve search_label alanı olan tüm koleksiyonlar).
 * acl_permissions'ta label ilişkilerden üretilir: "Özne · Kaynak · İşlem" (özne: rol, kullanıcı ya da Herkes).
 * sys_users'ta label ad ve soyaddan üretilir ("Ad Soyad", boşluklar kırpılır); ikisi de boşsa label olduğu gibi kalır.
 * sys_notification'da from_label gönderenin (from) label'ı; yalnızca yeni kayıtta ya da from değişince yazılır (okundu
 * işaretlemek gibi güncellemelerde gönderildiği andaki ad korunur). Gönderenin label'ı boşsa e-postası (yoksa arayüz
 * bildirimi "Sistem"den gelmiş gibi gösterirdi). from boşsa (sistem bildirimi) from_label boş.
 */
function applyLabels(app, record) {
	if (record.collection().name === 'acl_permissions') {
		const subject = labelOf(app, 'acl_roles', record.getString('role')) || labelOf(app, 'sys_users', record.getString('user')) || 'Herkes';
		const resource = labelOf(app, 'acl_resources', record.getString('resource'));
		const action = labelOf(app, 'acl_actions', record.getString('action'));
		// Alan sınırı 200 karakter; rol, kullanıcı ve kaynak adları birlikte aşabilir (aşınca izin satırı kaydedilemezdi)
		record.set('label', Array.from([subject, resource, action].join(' · ')).slice(0, 200).join(''));
	}
	if (record.collection().name === 'sys_users') {
		const fullName = [record.getString('name'), record.getString('surname')].join(' ').replace(/\s+/g, ' ').trim();
		if (fullName) record.set('label', fullName);
	}
	if (record.collection().name === 'sys_notification') {
		const from = record.getString('from');
		if (record.isNew() || from !== record.original().getString('from')) record.set('from_label', labelOf(app, 'sys_users', from, 'email'));
	}
	if (hasField(record, 'label') && hasField(record, 'search_label')) {
		record.set('search_label', normalizeSearch(record.getString('label')));
	}
}

/**
 * Kaynak güncellenirken: actions listesinden çıkarılan işlemlerin izin satırları da silinir (işlem geri eklenince eski
 * izinler kendiliğinden canlanmasın). İkisi tek işlemde (transaction): biri olmazsa diğeri de olmaz.
 */
function saveResource(e) {
	const actions = e.record.getStringSlice('actions');
	const removed = e.record
		.original()
		.getStringSlice('actions')
		.filter((id) => !actions.includes(id));
	if (removed.length === 0) return e.next();

	const app = e.app;
	app.runInTransaction((tx) => {
		e.app = tx;
		e.next();
		for (const action of removed) {
			const rows = tx.findRecordsByFilter('acl_permissions', 'resource = {:resource} && action = {:action}', '', 0, 0, { resource: e.record.id, action });
			for (const row of rows) tx.delete(row);
		}
	});
	e.app = app;
}

module.exports = {
	hello: (name) => {
		console.log('Hello ' + name);
	},
	normalizeSearch,
	applyLabels,
	saveResource
};
