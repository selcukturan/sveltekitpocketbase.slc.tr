/// <reference types="node" />
import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Renk sistemi kuralları (src/lib/css/s03_palette.css → s04_semantic.css → s08_theme.css). Kaynak dosyalar taranır;
// tarayıcı açılmaz. Eski sistem (numaralı skalalar, --token-*/--provider-*, dark: varyantı, .dark kuralları) geri
// gelmesin; bileşenler yalnızca anlamsal adları (bg-canvas, text-fg-muted, border-line, bg-accent…) kullansın.

function files(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return files(path);
		return /\.(svelte|ts|css|html)$/.test(name) ? [path] : [];
	});
}

const SOURCES = files('src').map((path) => ({ path, lines: readFileSync(path, 'utf8').split('\n') }));
const CSS_SYSTEM = ['src/lib/css/s03_palette.css', 'src/lib/css/s04_semantic.css'];

/** Kuralı çiğneyen satırlar: "dosya:satır: içerik" */
function violations(pattern: RegExp, allow: (path: string, line: string) => boolean = () => false) {
	return SOURCES.flatMap(({ path, lines }) =>
		lines.flatMap((line, i) => (pattern.test(line) && !allow(path, line) ? [`${path}:${i + 1}: ${line.trim().slice(0, 140)}`] : []))
	);
}

const COLOR_NAMES =
	'surface|primary|secondary|tertiary|quaternary|info|success|warning|error|danger|accent|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|night|white|black';

test('numaralı renk sınıfı yok (bg-surface-100, text-primary-700…); yalnızca anlamsal adlar', () => {
	const pattern = new RegExp(`(?<![\\w-])(?:[a-z0-9-]+:)*(?!palette-)[a-z][a-z-]*-(?:${COLOR_NAMES})-(?:token-)?\\d{2,3}(?![\\w-])`);
	expect(violations(pattern)).toEqual([]);
});

test('eski değişkenler yok (--token-*, --provider-*, --color-<ad>-<n>, --slc-system-*, --slc-input-bg)', () => {
	expect(violations(/--token-|--provider-|--color-[a-z]+-\d|--slc-system-|--slc-input-bg/)).toEqual([]);
});

test('koyu tema yalnızca light-dark() ile: dark: varyantı ve .dark kuralı yok', () => {
	// .dark yalnızca s04_semantic.css'te color-scheme'i çevirir. İstisna: tema düğmesi hangi ikonun görüneceğini seçer
	// (renk değil; light-dark() display'i değiştiremez, ikon ilk çizimde doğru olsun diye <html class="dark">'a bakar)
	const allowed = ['src/lib/css/s04_semantic.css', 'src/lib/components/ui/theme-toggle/theme-toggle.svelte'];
	expect(violations(/(?<![\w-])dark:[a-z]|\.dark\b(?!')/, (path, line) => allowed.includes(path) || /^\s*(\/\/|\/\*|\*)/.test(line))).toEqual([]);
});

test('palet yalnızca renk sistemi dosyalarında; bileşenler anlamsal adları kullanır', () => {
	// İstisnalar: gölge/perde için --palette-black; iki temada aynı kalması gereken öğeler; palet görüntüleyici (geliştirme)
	const allowedFiles = [
		...CSS_SYSTEM,
		'src/lib/components/ui/inputs/Bool.svelte', // topuz iki temada beyaz
		'src/routes/(app)/app/developments/components/colors/+page.svelte', // palet görüntüleyici
		'src/routes/(app)/app/developments/components/toggler/+page.svelte' // orta gri demo düğmesi
	];
	const allow = (path: string, line: string) => allowedFiles.includes(path) || !/--palette-(?!black\b)/.test(line);
	expect(violations(/--palette-/, allow)).toEqual([]);
});

test('karışımlar oklab ile (color-mix in srgb yok)', () => {
	expect(violations(/color-mix\(in srgb/)).toEqual([]);
});
