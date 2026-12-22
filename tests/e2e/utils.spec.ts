import { test, expect } from '@playwright/test';
import { chunkArray } from '../../src/lib/utils/common.ts';
import { writeXlsx } from '../../src/lib/utils/xlsx-write.ts';
import { unzip } from './helpers/xlsx.ts';

// Yardımcı fonksiyonların sınır durumları (saat dilimi: timezone.spec.ts).

test('formatBytes: birimler; sıfır, negatif, sonlu olmayan, birden küçük ve çok büyük değer', async ({ page }) => {
	await page.goto('/login'); // modül #lib kullanır: geliştirme sunucusundan yüklenir
	const texts = await page.evaluate(async () => {
		const path = '/src/lib/utils/input-helper.ts';
		const { formatBytes } = await import(/* @vite-ignore */ path);
		return [1, 1536, 1048576, 0, -5, NaN, Infinity, 0.5, 2 * 1024 ** 5].map((n) => formatBytes(n));
	});
	expect(texts).toEqual(['1 Bytes', '1.5 KB', '1 MB', '0 Bytes', '0 Bytes', '0 Bytes', '0 Bytes', '0.5 Bytes', '2048 TB']);
});

test('chunkArray: parçalar; geçersiz boyut hata verir (sonsuz döngü değil)', () => {
	expect(chunkArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
	expect(chunkArray([], 2)).toEqual([]);
	for (const size of [0, -1, NaN, 1.5]) expect(() => chunkArray([1], size), String(size)).toThrow(RangeError);
});

test('xlsx: başlık da hücre gibi 32.767 karaktere kırpılır (aşınca Excel dosyayı bozuk sayar)', async () => {
	const files = unzip(Buffer.from(await writeXlsx({ sheetName: 'a', header: ['x'.repeat(40_000)], rows: [['y'.repeat(40_000)]] })));
	const texts = [...files['xl/sharedStrings.xml'].matchAll(/<t [^>]*>([^<]*)<\/t>/g)].map((m) => m[1].length);
	expect(texts).toEqual([32_767, 32_767]);
});
