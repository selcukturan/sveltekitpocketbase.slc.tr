import { parseDateInputToIso, parseDatetimeInputToIso } from '#lib/utils/input-helper.js';

// Drawer Form test sayfasının senaryoları. Her senaryo iki kez açılır: hepsi isteğe bağlı ve hepsi gerekli şema.
// - start: açılıştaki veri ('none': create gibi hiç değer verilmez; 'a': dolu kayıt)
// - change: açılıştan CHANGE_DELAY ms sonra ne olur
//   - replace: veri nesnesi baştan değişir (ör. kayıt yeniden okundu: data = yeniKayıt)
//   - assign: aynı nesnenin alanları tek tek değişir (data.text = '...')
// - to: 'a' ve 'b' iki farklı dolu kayıt, 'empty' PocketBase'in boş alan değerleri ('', 0, false, [])

export type DataKey = 'a' | 'b' | 'empty';
export type Scenario = {
	id: string;
	label: string; // çeviri anahtarı
	start: 'none' | 'a';
	change?: { kind: 'replace' | 'assign'; to: DataKey };
};

export const CHANGE_DELAY = 1000;

export const SCENARIOS: Scenario[] = [
	{ id: 'empty', label: 'dev_dform_sc_empty', start: 'none' },
	{ id: 'filled', label: 'dev_dform_sc_filled', start: 'a' },
	{ id: 'load', label: 'dev_dform_sc_load', start: 'none', change: { kind: 'replace', to: 'a' } },
	{ id: 'replace', label: 'dev_dform_sc_replace', start: 'a', change: { kind: 'replace', to: 'b' } },
	{ id: 'replace_empty', label: 'dev_dform_sc_replace_empty', start: 'a', change: { kind: 'replace', to: 'empty' } },
	{ id: 'assign_fill', label: 'dev_dform_sc_assign_fill', start: 'none', change: { kind: 'assign', to: 'a' } },
	{ id: 'assign', label: 'dev_dform_sc_assign', start: 'a', change: { kind: 'assign', to: 'b' } },
	{ id: 'assign_empty', label: 'dev_dform_sc_assign_empty', start: 'a', change: { kind: 'assign', to: 'empty' } }
];

export const MODES = ['optional', 'required'] as const;
export type Mode = (typeof MODES)[number];

export type Data = {
	text?: string;
	email?: string;
	url?: string;
	_password?: string;
	number?: number;
	textarea?: string;
	date?: string;
	datetime?: string;
	bool?: boolean;
	select_single?: string;
	select_multiple?: string[];
	relation_single?: string;
	relation_multiple?: string[];
	file_single?: string;
	file_multiple?: string[];
};

export type RelationIds = { single: string[]; multiple: string[] };

/** 'a' ve 'b' iki farklı dolu kayıt, 'empty' boş alan değerleri. Relation için demo koleksiyonlarının gerçek id'leri. */
export function makeData(key: DataKey, ids: RelationIds): Data {
	if (key === 'empty') {
		return {
			text: '',
			email: '',
			url: '',
			_password: '',
			number: 0,
			textarea: '',
			date: '',
			datetime: '',
			bool: false,
			select_single: '',
			select_multiple: [],
			relation_single: '',
			relation_multiple: [],
			file_single: '',
			file_multiple: []
		};
	}
	const a = key === 'a';
	return {
		text: a ? 'Birinci metin' : 'İkinci metin',
		email: a ? 'bir@example.com' : 'iki@example.com',
		url: a ? 'https://example.com/bir' : 'https://example.com/iki',
		_password: a ? 'parola-bir' : 'parola-iki',
		number: a ? 12 : 34,
		textarea: a ? 'Birinci uzun metin' : 'İkinci uzun metin',
		date: parseDateInputToIso(a ? '2026-01-15' : '2026-02-20'),
		datetime: parseDatetimeInputToIso(a ? '2026-01-15T09:30' : '2026-02-20T14:45'),
		bool: true,
		select_single: a ? 'elma' : 'kiraz',
		select_multiple: a ? ['elma', 'armut'] : ['kiraz'],
		relation_single: (a ? ids.single[0] : ids.single[1]) ?? '',
		relation_multiple: a ? ids.multiple.slice(0, 2) : ids.multiple.slice(2, 3),
		file_single: a ? 'bir.txt' : 'iki.txt',
		file_multiple: a ? ['bir-a.txt', 'bir-b.txt'] : ['iki-a.txt']
	};
}
