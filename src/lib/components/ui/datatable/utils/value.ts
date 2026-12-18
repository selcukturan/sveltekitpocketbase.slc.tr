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
