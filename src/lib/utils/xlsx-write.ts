/**
 * Bağımlılıksız XLSX yazıcı: tek sayfa, ilk satır başlık (kalın, dondurulmuş, otomatik filtreli). Saf modül: DOM ve
 * Svelte kullanmaz; ZIP için tarayıcının CompressionStream'i gerekir (Node 18+ da destekler).
 *
 * Hücreler:
 * - string: metin (shared strings). Excel metni formül ya da sayı olarak yorumlamaz: '=1+1', '007' olduğu gibi kalır.
 * - number: sayı (sonlu olmalı; değilse metin yazılır)
 * - boolean: DOĞRU/YANLIŞ
 * - { date: ms } / { datetime: ms }: gerçek Excel tarihi. ms, gösterilecek takvim günü ve saatin UTC'de yazılmış hâli
 *   (saat dilimi çevirisi çağıranın işi). Excel'in gösteremediği tarihler (1900-03-01 öncesi, 9999 sonrası) metin olur.
 * - null: boş hücre
 */
export type XlsxCell = string | number | boolean | null | { date: number } | { datetime: number };

export type XlsxSheet = {
	sheetName: string;
	header: string[];
	rows: XlsxCell[][];
};

const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

// Excel sınırları
const MAX_TEXT = 32_767; // hücre başına karakter
const MIN_SERIAL = 61; // 1900-03-01: öncesinde Excel'in 1900 artık yıl hatası günleri bir kaydırır
const MAX_SERIAL = 2_958_465; // 9999-12-31
const DEFAULT_SHEET = 'Sheet1';

/** XML 1.0'da geçersiz kontrol karakterleri atılır: tek biri Excel'in dosyayı açmasını engeller */
const esc = (s: string) =>
	s
		// eslint-disable-next-line no-control-regex
		.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');

/**
 * Sayfa adı: \ / ? * : [ ] ve kontrol karakterleri atılır, baştaki ve sondaki kesme işareti silinir, en fazla 31
 * karakter; boş kalırsa varsayılan ad.
 */
export function cleanSheetName(name: string, fallback = DEFAULT_SHEET): string {
	const cleaned = name
		// eslint-disable-next-line no-control-regex
		.replace(/[\\/?*:[\]\u0000-\u001f\u007f]/g, '')
		.replace(/^[\s']+/, '')
		.slice(0, 31)
		.replace(/[\s']+$/, ''); // kesmeden sonra: 31. karakter de kesme işareti olabilir
	return cleaned || fallback;
}

/** UTC'de yazılmış takvim anı (ms) → Excel seri günü (1900 tarih sistemi) */
const serialOf = (ms: number) => ms / 86_400_000 + 25_569;

/** 1 → A, 27 → AA */
function columnName(n: number): string {
	let name = '';
	for (; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
	return name;
}

// Hücre stilleri (cellXfs sırası): 0 genel, 1 tarih (yerleşik 14), 2 tarih-saat (yerleşik 22), 3 kalın başlık.
// Yerleşik biçimler Excel'de kullanıcının bölge ayarıyla gösterilir (tr: 18.12.2026 14:30).
const STYLES =
	`${HEAD}<styleSheet xmlns="${NS}">` +
	'<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
	'<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
	'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
	'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
	'<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
	'<xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
	'<xf numFmtId="22" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
	'<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
	'<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

export async function writeXlsx({ sheetName, header: titles, rows }: XlsxSheet): Promise<Uint8Array<ArrayBuffer>> {
	const header = titles.map((title) => title.slice(0, MAX_TEXT));
	const strings = new Map<string, number>();
	let used = 0;
	const shared = (text: string) => {
		used++;
		let index = strings.get(text);
		if (index === undefined) strings.set(text, (index = strings.size));
		return index;
	};

	const colCount = header.length;
	const names = Array.from({ length: colCount }, (_, i) => columnName(i + 1));
	// Kolon genişliği: en uzun metin (karakter); tarihler sabit
	const widths = header.map((title) => title.length);
	const fit = (i: number, length: number) => {
		if (length > widths[i]) widths[i] = length;
	};

	const text = (value: string, ref: string, i: number) => {
		const clipped = value.length > MAX_TEXT ? value.slice(0, MAX_TEXT) : value;
		fit(i, clipped.length);
		return `<c r="${ref}" t="s"><v>${shared(clipped)}</v></c>`;
	};
	const dateCell = (ms: number, ref: string, i: number, withTime: boolean) => {
		if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) return ''; // Date'in aralığı dışı
		const serial = serialOf(ms);
		if (serial < MIN_SERIAL || serial >= MAX_SERIAL + 1) {
			// Excel'in gösteremediği tarih: metin 'YYYY-MM-DD[ HH:mm]' (yıl 4 haneyi aşarsa ISO'nun kendi biçimi)
			const iso = new Date(ms).toISOString();
			const day = iso.slice(0, iso.indexOf('T'));
			return text(withTime ? `${day} ${iso.slice(iso.indexOf('T') + 1, iso.indexOf('T') + 6)}` : day, ref, i);
		}
		fit(i, withTime ? 16 : 10);
		return `<c r="${ref}" s="${withTime ? 2 : 1}"><v>${serial}</v></c>`;
	};
	const cellXml = (cell: XlsxCell, ref: string, i: number): string => {
		if (cell === null) return '';
		if (typeof cell === 'string') return cell === '' ? '' : text(cell, ref, i);
		if (typeof cell === 'number') {
			if (!Number.isFinite(cell)) return text(String(cell), ref, i);
			fit(i, String(cell).length);
			return `<c r="${ref}"><v>${cell}</v></c>`;
		}
		if (typeof cell === 'boolean') return `<c r="${ref}" t="b"><v>${cell ? 1 : 0}</v></c>`;
		if ('date' in cell) return dateCell(cell.date, ref, i, false);
		return dateCell(cell.datetime, ref, i, true);
	};

	// Satırlar parça parça diziye; sonda tek birleştirme (büyük listede ara metinler büyümez)
	const parts: string[] = [];
	parts.push(`<row r="1">${header.map((title, i) => `<c r="${names[i]}1" t="s" s="3"><v>${shared(title)}</v></c>`).join('')}</row>`);
	for (let r = 0; r < rows.length; r++) {
		const n = r + 2;
		const cells = rows[r];
		let xml = `<row r="${n}">`;
		for (let i = 0; i < colCount; i++) xml += cellXml(cells[i] ?? null, `${names[i]}${n}`, i);
		parts.push(xml + '</row>');
	}

	const last = `${names[colCount - 1] ?? 'A'}${rows.length + 1}`;
	const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(60, Math.max(12, w + 2))}" customWidth="1"/>`).join('');
	const name = cleanSheetName(sheetName);
	// Başlık satırı dondurulur (pane), otomatik filtre bütün aralıkta; Excel filtre için gizli bir ad da bekler
	const sheet =
		`${HEAD}<worksheet xmlns="${NS}" xmlns:r="${REL}">` +
		`<dimension ref="A1:${last}"/>` +
		'<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' +
		'<sheetFormatPr defaultRowHeight="15"/>' +
		(colCount ? `<cols>${cols}</cols>` : '') +
		`<sheetData>${parts.join('')}</sheetData>` +
		(colCount ? `<autoFilter ref="A1:${last}"/>` : '') +
		'</worksheet>';
	const quoted = `'${name.replace(/'/g, "''")}'`;

	return zip({
		'[Content_Types].xml': `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>`,
		'_rels/.rels': `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
		'xl/workbook.xml':
			`${HEAD}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets><sheet name="${esc(name)}" sheetId="1" r:id="rId1"/></sheets>` +
			(colCount
				? `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">${esc(quoted)}!$A$1:$${names[colCount - 1]}$${rows.length + 1}</definedName></definedNames>`
				: '') +
			'</workbook>',
		'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rId3" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`,
		'xl/styles.xml': STYLES,
		'xl/sharedStrings.xml': `${HEAD}<sst xmlns="${NS}" count="${used}" uniqueCount="${strings.size}">${[...strings.keys()].map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join('')}</sst>`,
		'xl/worksheets/sheet1.xml': sheet
	});
}

// ---------------------------------------------------------------------------------------------------------------
// ZIP (deflate-raw + CRC32; tarih alanları sabit 1980-01-01)

const CRC_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let n = 0; n < 256; n++) {
		let c = n;
		for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		table[n] = c >>> 0;
	}
	return table;
})();

function crc32(bytes: Uint8Array): number {
	let c = 0xffffffff;
	for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

const deflate = async (bytes: Uint8Array<ArrayBuffer>) =>
	new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());

async function zip(files: Record<string, string>): Promise<Uint8Array<ArrayBuffer>> {
	const encoder = new TextEncoder();
	const parts: Uint8Array<ArrayBuffer>[] = [];
	const directory: Uint8Array<ArrayBuffer>[] = [];
	let offset = 0;
	let count = 0;
	for (const [path, content] of Object.entries(files)) {
		const name = encoder.encode(path);
		const raw = encoder.encode(content);
		const data = await deflate(raw);
		// Yerel başlık ile dizin kaydının ortak 26 baytı: sürüm, bayraklar, yöntem (8: deflate), saat, tarih, CRC, boyutlar
		const common = new DataView(new ArrayBuffer(26));
		common.setUint16(0, 20, true);
		common.setUint16(4, 8, true);
		common.setUint16(8, 0x21, true);
		common.setUint32(10, crc32(raw), true);
		common.setUint32(14, data.length, true);
		common.setUint32(18, raw.length, true);
		common.setUint16(22, name.length, true);

		const local = new Uint8Array(30);
		new DataView(local.buffer).setUint32(0, 0x04034b50, true);
		local.set(new Uint8Array(common.buffer), 4);
		parts.push(local, name, data);

		const entry = new Uint8Array(46);
		const view = new DataView(entry.buffer);
		view.setUint32(0, 0x02014b50, true);
		view.setUint16(4, 20, true);
		entry.set(new Uint8Array(common.buffer), 6);
		view.setUint32(42, offset, true);
		directory.push(entry, name);
		offset += local.length + name.length + data.length;
		count++;
	}
	const size = directory.reduce((sum, part) => sum + part.length, 0);
	const end = new Uint8Array(22);
	const view = new DataView(end.buffer);
	view.setUint32(0, 0x06054b50, true);
	view.setUint16(8, count, true);
	view.setUint16(10, count, true);
	view.setUint32(12, size, true);
	view.setUint32(16, offset, true);
	return new Uint8Array(await new Blob([...parts, ...directory, end]).arrayBuffer());
}
