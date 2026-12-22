// Demo verisi üreteci (saf): demo_crud için rastgele kayıt. Sunucuda "10.000 kayıt ekle" (lib/remotes/demo.remote.ts) ve
// e2e test kurulumu (tests/e2e/auth.setup.ts: veritabanında az kayıt varsa) aynı üreteci kullanır.

/**
 * Demo formlarının dosya sınırları (dosya başına). Demo hesabı herkese açık: HTML, SVG gibi betik taşıyabilen türler yok.
 * demo_crud alanları PocketBase'de de aynı (migration 1797955200_demo_file_limits.js); birini değiştirirseniz ikisini de değiştirin.
 */
export const DEMO_FILE = { maxSize: 1024 * 1024, mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'] };

const WORDS = ['üzüm', 'bağ', 'hasat', 'fıçı', 'mahzen', 'asma', 'şıra', 'kiraz', 'elma', 'armut', 'zeytin', 'incir', 'nar', 'ayva', 'dut', 'kayısı'];
const DOMAINS = ['example.com', 'example.org', 'example.net'];
const SINGLE = ['linux', 'mac', 'windows'];
const MULTIPLE = ['html', 'css', 'javascript'];

const int = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)];
const maybe = <T>(value: T, emptyRatio = 0.2): T | '' => (Math.random() < emptyRatio ? '' : value);
const subset = <T>(list: readonly T[]) => list.filter(() => Math.random() < 0.4);
const pad = (n: number) => String(n).padStart(2, '0');

// Son iki yıldan rastgele gün (PocketBase tarih biçimi: 'YYYY-MM-DD 00:00:00.000Z') ve an
function randomDay() {
	const d = new Date(Date.now() - int(0, 730) * 86_400_000);
	return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} 00:00:00.000Z`;
}
const randomMoment = () => new Date(Date.now() - int(0, 730 * 86_400) * 1000).toISOString().replace('T', ' ');

/** demo_crud kaydı; relation alanları için ilişkili koleksiyonların id'leri verilir. index: metne eklenen sıra no. */
export function randomDemoRecord(index: number, relationsSingle: readonly string[], relationsMultiple: readonly string[]) {
	const title = `${pick(WORDS)} ${pick(WORDS)} ${index}`;
	return {
		text_required: title,
		label: title, // search_label hook'ta üretilir
		text_optional: maybe(`${pick(WORDS)} ${int(1, 999)}`),
		number_optional: Math.random() < 0.1 ? null : Math.round((Math.random() * 11_000 - 1_000) * 100) / 100,
		select_optional_single: maybe(pick(SINGLE)),
		select_optional_multiple: subset(MULTIPLE),
		relation_optional_single: relationsSingle.length ? maybe(pick(relationsSingle)) : '',
		relation_optional_multiple: subset(relationsMultiple),
		bool_optional: Math.random() < 0.5,
		date_optional: maybe(randomDay()),
		datetime_optional: maybe(randomMoment()),
		email_optional: maybe(`user${int(1, 9999)}@${pick(DOMAINS)}`),
		url_optional: maybe(`https://${pick(DOMAINS)}/${pick(WORDS)}`, 0.5),
		textarea_optional: maybe(Array.from({ length: int(3, 12) }, () => pick(WORDS)).join(' '), 0.5)
	};
}

const LOREM =
	'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat'.split(
		' '
	);
const loremSentence = (min: number, max: number) => {
	const text = Array.from({ length: int(min, max) }, () => pick(LOREM)).join(' ');
	return text[0].toUpperCase() + text.slice(1);
};

/** Demo kullanıcısının bildirimi: içeriği ziyaretçi değil sunucu üretir (başlık 2–5 kelime, mesaj 1–6 cümle). */
export const randomLoremNotification = () => ({
	title: loremSentence(2, 5),
	message: Array.from({ length: int(1, 6) }, () => `${loremSentence(4, 14)}.`).join(' ')
});
