import type { Column, ColumnType } from '../types.js';

// Hücre değerinin tipi ve boşluğu: tablo hücresi (Value.svelte) ve dışa aktarma (export.ts) aynı kuralı kullanır.

export type ValueKind = Exclude<ColumnType, 'actions' | 'select'>;

// PocketBase tarih biçimi: '2026-11-17 10:20:30.123Z' (boşluklu) ya da ISO 'T'
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Tip verilmediyse değerden tahmin eder.
 * Not: Çalışma anında yalnızca JS değeri görülür. Boş metin, ID ya da '5' gibi metinler 'text' sayılır;
 * kesin sonuç için kolona `type` verin.
 */
export function inferType(value: unknown): ValueKind {
	if (typeof value === 'boolean') return 'bool';
	if (typeof value === 'number') return 'number';
	if (Array.isArray(value)) return 'list';
	if (value !== null && typeof value === 'object') return 'json';
	if (typeof value === 'string') {
		if (DATE_RE.test(value)) return 'date';
		if (DATETIME_RE.test(value)) return 'datetime';
	}
	return 'text';
}

/** Kolonun tipi (actions/select değilse), yoksa değerden tahmin */
export const kindOf = (type: Column<unknown>['type'], value: unknown): ValueKind => (type && type !== 'actions' && type !== 'select' ? type : inferType(value));

/** Boş değer: null, undefined, '' ya da boş dizi (tabloda '—') */
export const isEmpty = (value: unknown) => value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

/**
 * Seçenekli kolonda değerin etiketi: options'ta { value, label } varsa label, yoksa değerin kendisi. Dizi (çoklu seçim)
 * elemanları tek tek çevrilir. Tablo hücresi, kayıt görünümü ve dışa aktarma aynı etiketi gösterir (düzenleyicinin
 * açılır listesi gibi).
 */
export function optionLabel(options: Column<unknown>['options'], value: unknown): unknown {
	if (!options?.length || isEmpty(value)) return value;
	const labels = labelsOf(options);
	if (!labels) return value; // yalnızca düz metin seçenekler: hücre başına arama yapılmaz
	const one = (item: unknown) => labels.get(item as string) ?? item;
	return Array.isArray(value) ? value.map(one) : one(value);
}

// Seçenek listesi başına bir kez: değer → etiket (etiketli seçenek yoksa null). options readonly'dir; liste değişince
// (ör. $derived yeniden hesaplanınca) yeni dizi gelir ve yeniden kurulur.
const labelCache = new WeakMap<NonNullable<Column<unknown>['options']>, Map<string, string> | null>();
function labelsOf(options: NonNullable<Column<unknown>['options']>) {
	let labels = labelCache.get(options);
	if (labels === undefined) {
		const pairs = options.flatMap((option) => (typeof option === 'string' ? [] : [[option.value, option.label] as const]));
		labelCache.set(options, (labels = pairs.length ? new Map(pairs) : null));
	}
	return labels;
}
