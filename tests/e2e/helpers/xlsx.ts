/// <reference types="node" />
import { inflateRawSync } from 'node:zlib';
import type { Download } from '@playwright/test';

// İndirilen .xlsx'i açar (yeni bağımlılık yok: ZIP merkez dizini elle okunur, deflate zlib ile) ve sayfadaki hücreleri
// verir. Yalnızca bu projenin yazıcısının ürettiği biçim için (tek sayfa, shared strings, satır içi stiller).

export type XlsxCellRead = { ref: string; type: 'string' | 'number' | 'bool' | 'date' | 'datetime' | 'header'; value: string | number | boolean };

/** ZIP → { yol: metin } */
export function unzip(buffer: Buffer): Record<string, string> {
	const files: Record<string, string> = {};
	const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
	if (end < 0) throw new Error('ZIP sonu bulunamadı');
	const count = buffer.readUInt16LE(end + 10);
	let pos = buffer.readUInt32LE(end + 16);
	for (let i = 0; i < count; i++) {
		if (buffer.readUInt32LE(pos) !== 0x02014b50) throw new Error('ZIP dizin kaydı bozuk');
		const method = buffer.readUInt16LE(pos + 10);
		const size = buffer.readUInt32LE(pos + 20);
		const nameLength = buffer.readUInt16LE(pos + 28);
		const extra = buffer.readUInt16LE(pos + 30);
		const comment = buffer.readUInt16LE(pos + 32);
		const offset = buffer.readUInt32LE(pos + 42);
		const name = buffer.toString('utf8', pos + 46, pos + 46 + nameLength);
		const dataStart = offset + 30 + buffer.readUInt16LE(offset + 26) + buffer.readUInt16LE(offset + 28);
		const data = buffer.subarray(dataStart, dataStart + size);
		files[name] = (method === 8 ? inflateRawSync(data) : data).toString('utf8');
		pos += 46 + nameLength + extra + comment;
	}
	return files;
}

const unescape = (s: string) =>
	s
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, '&');

export type XlsxRead = { files: Record<string, string>; sheetName: string; rows: XlsxCellRead[][]; fileName: string };

/** İndirmeyi okur: satırlar (ilk satır başlık), her satırda yalnızca yazılmış hücreler (boş hücre hiç yazılmaz) */
export async function readDownload(download: Download): Promise<XlsxRead> {
	const stream = await download.createReadStream();
	const chunks: Buffer[] = [];
	for await (const chunk of stream) chunks.push(chunk as Buffer);
	const files = unzip(Buffer.concat(chunks));
	const strings = [...files['xl/sharedStrings.xml'].matchAll(/<si><t xml:space="preserve">([\s\S]*?)<\/t><\/si>/g)].map((m) => unescape(m[1]));
	const sheetName = unescape(/<sheet name="([^"]*)"/.exec(files['xl/workbook.xml'])![1]);
	const rows = [...files['xl/worksheets/sheet1.xml'].matchAll(/<row r="\d+">([\s\S]*?)<\/row>/g)].map((row) =>
		[...row[1].matchAll(/<c r="([A-Z]+\d+)"((?: [a-z]+="[^"]*")*)><v>([^<]*)<\/v><\/c>/g)].map(([, ref, attrs, raw]): XlsxCellRead => {
			const t = / t="(\w+)"/.exec(attrs)?.[1];
			const s = / s="(\d+)"/.exec(attrs)?.[1];
			if (t === 's') return { ref, type: s === '3' ? 'header' : 'string', value: strings[Number(raw)] };
			if (t === 'b') return { ref, type: 'bool', value: raw === '1' };
			if (s === '1') return { ref, type: 'date', value: Number(raw) };
			if (s === '2') return { ref, type: 'datetime', value: Number(raw) };
			return { ref, type: 'number', value: Number(raw) };
		})
	);
	return { files, sheetName, rows, fileName: download.suggestedFilename() };
}

/** Excel seri günü → 'YYYY-MM-DD HH:mm' (seri günün duvar saati, UTC'de okunur) */
export const serialToText = (serial: number) => {
	const iso = new Date(Math.round((serial - 25_569) * 86_400_000)).toISOString();
	return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
};

/** 'A1' → kolon harfi */
export const colOf = (ref: string) => /^[A-Z]+/.exec(ref)![0];
