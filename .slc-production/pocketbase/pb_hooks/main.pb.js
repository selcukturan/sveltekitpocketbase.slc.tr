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

// label → search_label (Türkçe arama: büyük/küçük harf ve aksan farkı olmadan). label ve search_label alanı olan tüm
// koleksiyonlarda; remote fonksiyonlardan da PocketBase panelinden de yapılan kayıtta. acl_permissions'ta label
// ilişkilerden üretilir (utils.applyLabels).
onRecordCreate((e) => {
	require(`${__hooks}/utils.js`).applyLabels(e.app, e.record);
	e.next();
});
onRecordUpdate((e) => {
	require(`${__hooks}/utils.js`).applyLabels(e.app, e.record);
	e.next();
});

// Bildirimi gönderen (from) ve etiketi (from_label) her zaman sunucuda, oturumdaki kullanıcıdan yazılır; istemcinin
// gönderdiği değerler yok sayılır. e.auth her istekte veritabanından okunur: label güncel (ad/soyad değişse de).
// Süper kullanıcı (PocketBase paneli, sistem bildirimi) yazdığını korur: from boş = "Sistem". Kod içinden kaydetmeler
// (e.app.save) bu hook'tan geçmez. Kural (createRule) bu yüzden from/from_label'ı denetlemez (1796895000_notification_sender.js).
onRecordCreateRequest((e) => {
	if (e.auth && e.auth.collection().name === 'sys_users') {
		e.record.set('from', e.auth.id);
		e.record.set('from_label', e.auth.getString('label'));
	}
	e.next();
}, 'sys_notification');
