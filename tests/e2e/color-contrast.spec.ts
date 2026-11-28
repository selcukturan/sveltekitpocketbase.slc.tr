import { test, expect, type Page } from '@playwright/test';

// Anlamsal renkler (src/lib/css/s04_semantic.css): her iki temada metin/zemin çiftlerinin WCAG kontrast oranı.
// Renkler tarayıcıda çözülür (light-dark, color-mix dahil) ve tuvale boyanır; saydam renkler altındaki zeminle
// birleştirilerek ölçülür. Hedefler: ana metin 7, metin 4.5 (AA), ikincil metin ve metin dışı öğeler 3.

type Pair = { fg: string; bg: string; on?: string; min: number };

const SURFACES = ['--bg-chrome', '--bg-canvas', '--bg-card', '--bg-overlay', '--bg-input'];

const PAIRS: Pair[] = [
	...SURFACES.flatMap((bg) => [
		{ fg: '--fg', bg, min: 7 },
		{ fg: '--fg-muted', bg, min: 4.5 },
		{ fg: '--fg-subtle', bg, min: 3 }
	]),
	{ fg: '--fg', bg: '--bg-muted', min: 4.5 },
	{ fg: '--fg-inverse', bg: '--bg-inverse', min: 7 },
	{ fg: '--focus', bg: '--bg-canvas', min: 3 },
	{ fg: '--focus', bg: '--bg-card', min: 3 },
	// Marka
	{ fg: '--accent-fg', bg: '--accent', min: 4.5 },
	{ fg: '--accent-fg', bg: '--accent-hover', min: 4.5 },
	{ fg: '--accent-text', bg: '--bg-canvas', min: 4.5 },
	{ fg: '--accent-text', bg: '--bg-card', min: 4.5 },
	{ fg: '--accent-text', bg: '--accent-soft', on: '--bg-card', min: 4.5 },
	{ fg: '--fg', bg: '--bg-selected', on: '--bg-chrome', min: 7 },
	// Durum renkleri
	...['danger', 'success', 'warning', 'info'].flatMap((k) => [
		{ fg: `--${k}-fg`, bg: `--${k}`, min: 4.5 },
		{ fg: `--${k}-text`, bg: '--bg-canvas', min: 4.5 },
		{ fg: `--${k}-text`, bg: '--bg-card', min: 4.5 },
		{ fg: `--${k}-text`, bg: `--${k}-soft`, on: '--bg-card', min: 4.5 }
	])
];

async function measure(page: Page, pairs: Pair[]) {
	return page.evaluate((pairs) => {
		const probe = document.createElement('div');
		document.documentElement.appendChild(probe);
		const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
		// Değişkeni çözülmüş renge çevir (light-dark probe'un color-scheme'ine göre çözülür)
		const resolve = (name: string) => {
			probe.style.backgroundColor = `var(${name})`;
			return getComputedStyle(probe).backgroundColor;
		};
		// Katmanları üst üste boya, sonucu sRGB oku
		const paint = (...names: string[]) => {
			ctx.clearRect(0, 0, 1, 1);
			for (const n of names) {
				ctx.fillStyle = resolve(n);
				ctx.fillRect(0, 0, 1, 1);
			}
			return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
		};
		const lum = ([r, g, b]: number[]) => {
			const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
			return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
		};
		const out = pairs.map((p) => {
			const base = p.on ? [p.on, p.bg] : [p.bg];
			const bg = paint(...base);
			const fg = paint(...base, p.fg);
			const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
			return { ...p, ratio: Math.round(((a + 0.05) / (b + 0.05)) * 100) / 100 };
		});
		probe.remove();
		return out;
	}, pairs);
}

// Yüksek kontrast kipi (prefers-contrast: more): ikincil metin AAA, önemsiz metin AA, girdi/kart kenarlığı 3:1
const MORE_PAIRS: Pair[] = [
	...SURFACES.flatMap((bg) => [
		{ fg: '--fg-muted', bg, min: 7 },
		{ fg: '--fg-subtle', bg, min: 4.5 },
		{ fg: '--line-strong', bg, on: bg, min: 3 }
	]),
	{ fg: '--focus', bg: '--bg-canvas', min: 4.5 },
	{ fg: '--focus', bg: '--bg-card', min: 4.5 }
];

for (const [theme, contrast] of [
	['light', 'no-preference'],
	['dark', 'no-preference'],
	['light', 'more'],
	['dark', 'more']
] as const) {
	test(`anlamsal renk kontrastı: ${theme}${contrast === 'more' ? ' (yüksek kontrast)' : ''}`, async ({ page }) => {
		await page.emulateMedia({ contrast });
		await page.addInitScript((t) => localStorage.setItem('slc:theme', JSON.stringify({ preference: t, current: t })), theme);
		await page.goto('/');
		await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(theme);
		await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fg').trim())).not.toBe('');

		const results = await measure(page, contrast === 'more' ? [...PAIRS, ...MORE_PAIRS] : PAIRS);
		// Değer ayarlarken tüm oranları görmek için: CONTRAST_REPORT=1 npx playwright test color-contrast --no-deps
		if (process.env.CONTRAST_REPORT) console.table(results.map((r) => ({ fg: r.fg, bg: r.on ? `${r.bg} / ${r.on}` : r.bg, oran: r.ratio, hedef: r.min })));
		const failed = results.filter((r) => r.ratio < r.min);
		const fmt = (r: (typeof results)[number]) => `${r.fg} / ${r.bg}${r.on ? ` (${r.on} üstünde)` : ''}: ${r.ratio} < ${r.min}`;
		expect(failed.map(fmt), `${theme} temada yetersiz kontrast`).toEqual([]);
	});
}
