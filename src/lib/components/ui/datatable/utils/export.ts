import type { Column, Row } from '../types.js';
import type { XlsxCell, XlsxSheet } from '#lib/utils/xlsx-write.js';
import { kindOf, isEmpty, optionLabel } from './value.js';
import { offsetMs, parsePbDate, utcToWall } from '#lib/utils/timezone.js';

// Tablo → XLSX sayfası. Saf: DOM ve Svelte yok (yazıcı ayrı modülde, bkz. utils/xlsx-write.ts).
// Hücre tipi tablodaki gösterimle aynı kuraldan (kolonun type'ı, yoksa değerden tahmin; utils/value.ts).

/** Dışa aktarılan kolon: gizli kolonlar, actions/select tipleri ve '_' ile başlayan sanal kolonlar hariç */
export const isExportable = <TData>(col: Column<TData>) => col.type !== 'actions' && col.type !== 'select' && !String(col.field).startsWith('_');

/** Hücre değeri → XLSX hücresi. timeZone: datetime'ın duvar saati (config.timezone) */
export function toCell(value: unknown, type: Column<unknown>['type'], timeZone: string): XlsxCell {
	if (isEmpty(value)) return null;
	switch (kindOf(type, value)) {
		case 'number':
			return typeof value === 'number' && Number.isFinite(value) ? value : String(value);
		case 'bool':
			return typeof value === 'boolean' ? value : String(value);
		case 'date': {
			// Takvim günü UTC'de tutulur ('YYYY-MM-DD 00:00:00.000Z'): gün UTC'den okunur, kaymaz
			const d = parsePbDate(value);
			return d ? { date: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) } : String(value);
		}
		case 'datetime': {
			// Gerçek an → uygulama saat dilimindeki duvar saati (tablodaki gösterimle aynı; bilgisayarın saat dilimi değil)
			const d = parsePbDate(value);
			return d ? { datetime: d.getTime() + offsetMs(d, timeZone) } : String(value);
		}
		case 'list':
			return Array.isArray(value) ? value.map(String).join(', ') : String(value);
		case 'json':
			return JSON.stringify(value);
		default:
			return typeof value === 'object' ? JSON.stringify(value) : String(value);
	}
}

/** Yüklü satırlar ve görünür kolonlar → başlık + hücreler. label: başlık metni (tablodaki gibi t(label)) */
export function toSheet<TData extends Row>(
	columns: Column<TData>[],
	items: TData[],
	{ sheetName, label, timeZone }: { sheetName: string; label: (col: Column<TData>) => string; timeZone: string }
): XlsxSheet {
	const cols = columns.filter(isExportable);
	return {
		sheetName,
		header: cols.map(label),
		// exportValue yazılacak değeri kendisi verir; alan değeri seçenekliyse etiketi yazılır (tablodaki gibi)
		rows: items.map((row) =>
			cols.map((col) => toCell(col.exportValue ? col.exportValue(row) : optionLabel(col.options, row[col.field as keyof TData]), col.type, timeZone))
		)
	};
}

/** Dosya adında geçersiz karakterler (Windows dahil) ve kontrol karakterleri atılır */
export const cleanFileName = (name: string) =>
	name
		// eslint-disable-next-line no-control-regex
		.replace(/[<>:"/\\|?*\u0000-\u001f\u007f]/g, '')
		.replace(/\s+/g, ' ')
		.trim()
		.replace(/^\.+|\.+$/g, '');

/** 'Basit CRUD' → 'basit-crud' (Türkçe harfler ASCII karşılığına) */
export const slugify = (text: string) =>
	text
		.replace(/ı/g, 'i')
		.replace(/İ/g, 'I')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 80)
		.replace(/-+$/, '');

/**
 * İndirilecek dosyanın adı.
 * - fileName verilirse o (temizlenir, .xlsx eklenir)
 * - verilmezse kaynak metnin slug'ı + bugünün tarihi (uygulama saat diliminde): 'basit-crud-2026-12-18.xlsx'
 */
export function exportFileName({ fileName, source, now, timeZone }: { fileName?: string; source: string; now: Date; timeZone: string }): string {
	const given = fileName ? cleanFileName(fileName).replace(/\.xlsx$/i, '') : '';
	if (given) return `${given}.xlsx`;
	return `${slugify(source) || 'tablo'}-${utcToWall(now, timeZone).slice(0, 10)}.xlsx`;
}
