// Canlı demonun periyodik sıfırlanması (main.pb.js → cronAdd; yalnızca DEMO_RESET_CRON tanımlıysa).
// Demo hesabı tüm ziyaretçilerde ortak ve günlük sınırları tarayıcıda (src/lib/app/demo-quota.ts); sunucu tarafında
// sınır yok. Ziyaretçilerin bıraktıkları (bildirimler, Basit CRUD'daki kayıtlar ve dosyalar) bu iş ile temizlenir:
// 1. Demo rolündeki (seviye 0–99) kullanıcıların gönderdiği bildirimler silinir.
// 2. demo_crud boşaltılır (kayıtlar silinince dosyaları da silinir) ve DEMO_ROWS rastgele kayıtla yeniden doldurulur.
// Üreteç src/lib/app/demo-data.ts → randomDemoRecord'un sadeleştirilmiş kopyasıdır; aynı sonucu vermesi gerekmez.
// Hepsi tek işlemde (transaction): yarıda kalırsa hiçbir şey değişmez.

const DEMO_MAX_LEVEL = 100; // src/lib/app/acl/access.ts ile aynı
const DEMO_ROWS = 10000; // "10.000 kayıt ekle" düğmesiyle aynı (src/lib/remotes/demo.remote.ts → SEED_COUNT)

const WORDS = ['üzüm', 'bağ', 'hasat', 'fıçı', 'mahzen', 'asma', 'şıra', 'kiraz', 'elma', 'armut', 'zeytin', 'incir', 'nar', 'ayva', 'dut', 'kayısı'];
const DOMAINS = ['example.com', 'example.org', 'example.net'];
const SINGLE = ['linux', 'mac', 'windows'];
const MULTIPLE = ['html', 'css', 'javascript'];

const int = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (list) => list[int(0, list.length - 1)];
const maybe = (value, emptyRatio) => (Math.random() < (emptyRatio ?? 0.2) ? '' : value);
const subset = (list) => list.filter(() => Math.random() < 0.4);
const pad = (n) => String(n).padStart(2, '0');
const day = () => {
	const d = new Date(Date.now() - int(0, 730) * 86400000);
	return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} 00:00:00.000Z`;
};
const moment = () => new Date(Date.now() - int(0, 730 * 86400) * 1000).toISOString().replace('T', ' ');

function record(index, single, multiple) {
	const title = `${pick(WORDS)} ${pick(WORDS)} ${index}`;
	return {
		text_required: title,
		label: title, // search_label hook'ta üretilir (utils.applyLabels)
		text_optional: maybe(`${pick(WORDS)} ${int(1, 999)}`),
		number_optional: Math.random() < 0.1 ? null : Math.round((Math.random() * 11000 - 1000) * 100) / 100,
		select_optional_single: maybe(pick(SINGLE)),
		select_optional_multiple: subset(MULTIPLE),
		relation_optional_single: single.length ? maybe(pick(single)) : '',
		relation_optional_multiple: subset(multiple),
		bool_optional: Math.random() < 0.5,
		date_optional: maybe(day()),
		datetime_optional: maybe(moment()),
		email_optional: maybe(`user${int(1, 9999)}@${pick(DOMAINS)}`),
		url_optional: maybe(`https://${pick(DOMAINS)}/${pick(WORDS)}`, 0.5),
		textarea_optional: maybe(Array.from({ length: int(3, 12) }, () => pick(WORDS)).join(' '), 0.5)
	};
}

function run(app) {
	const started = Date.now();
	let notifications = 0;
	let removed = 0;
	app.runInTransaction((tx) => {
		for (const item of tx.findRecordsByFilter('sys_notification', 'from.role.level ?< {:max}', '', 0, 0, { max: DEMO_MAX_LEVEL })) {
			tx.delete(item);
			notifications++;
		}

		for (const item of tx.findAllRecords('demo_crud')) {
			tx.delete(item);
			removed++;
		}
		const single = tx.findAllRecords('demo_relation_input_single').map((r) => r.id);
		const multiple = tx.findAllRecords('demo_relation_input_multiple').map((r) => r.id);
		const collection = tx.findCollectionByNameOrId('demo_crud');
		for (let i = 1; i <= DEMO_ROWS; i++) tx.save(new Record(collection, record(i, single, multiple)));
	});
	console.log(`[demo_reset] ${notifications} bildirim silindi; demo_crud: ${removed} kayıt silindi, ${DEMO_ROWS} kayıt eklendi (${Date.now() - started} ms)`);
}

module.exports = { run };
