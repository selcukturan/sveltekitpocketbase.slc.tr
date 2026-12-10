/// <reference path="../pb_data/types.d.ts" />
onBootstrap((e) => {
	const utils = require(`${__hooks}/utils.js`);
	utils.hello('world.');
	console.log('App initialized!');

	// 🔼 e.next() öncesi: uygulama henüz kurulmadı, veritabanına erişilemez (erişim hata verir).
	e.next();
	// 🔽 e.next() sonrası: veritabanı açık (e.app ile okunup yazılabilir).

	// e.app
});

// Kayıt kaydedilmeden önce etiketler (utils.applyLabels): label → search_label (Türkçe arama: büyük/küçük harf ve aksan
// farkı olmadan) label ve search_label alanı olan tüm koleksiyonlarda; acl_permissions label'ı ilişkilerden, sys_users
// label'ı ad ve soyaddan, sys_notification from_label'ı gönderenden (from). Remote fonksiyonlardan, PocketBase panelinden
// ve kod içinden (e.app.save) yapılan her kayıtta çalışır.
onRecordCreate((e) => {
	require(`${__hooks}/utils.js`).applyLabels(e.app, e.record);
	e.next();
});
onRecordUpdate((e) => {
	require(`${__hooks}/utils.js`).applyLabels(e.app, e.record);
	e.next();
});

// Bildirimi gönderen (from) her zaman oturumdaki kullanıcıdır; istemcinin gönderdiği değer yok sayılır. İsteği yapanı
// (e.auth) yalnızca istek hook'u bilir; etiketi (from_label) yukarıdaki onRecordCreate from'dan yazar. Süper kullanıcı
// (PocketBase paneli) from'u kendisi seçer, boş bırakırsa sistem bildirimi ("Sistem"). Kural (createRule) bu yüzden
// from/from_label'ı denetlemez (1796895000_notification_sender.js).
onRecordCreateRequest((e) => {
	if (e.auth && e.auth.collection().name === 'sys_users') e.record.set('from', e.auth.id);
	e.next();
}, 'sys_notification');
