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
// label'ı ad ve soyaddan, sys_notification from_label'ı gönderenden (from; gönderenin oturumdaki kullanıcı olmasını
// createRule denetler). Remote fonksiyonlardan, PocketBase panelinden ve kod içinden (e.app.save) yapılan her kayıtta.
onRecordCreate((e) => {
	require(`${__hooks}/utils.js`).applyLabels(e.app, e.record);
	e.next();
});
onRecordUpdate((e) => {
	require(`${__hooks}/utils.js`).applyLabels(e.app, e.record);
	e.next();
});

// Kaynaktan çıkarılan işlemin izin satırları da silinir (utils.saveResource)
onRecordUpdate((e) => {
	require(`${__hooks}/utils.js`).saveResource(e);
}, 'acl_resources');

// Canlı demo: demo verisini periyodik sıfırlar (utils yerine demo_reset.js). Yalnızca DEMO_RESET_CRON tanımlıysa
// (.env.production; cron biçimi, saat UTC). Geliştirmede ve kendi kurulumunuzda tanımlı değilse hiçbir şey yapmaz.
if ($os.getenv('DEMO_RESET_CRON')) {
	cronAdd('demo_reset', $os.getenv('DEMO_RESET_CRON'), () => {
		require(`${__hooks}/demo_reset.js`).run($app);
	});
}
