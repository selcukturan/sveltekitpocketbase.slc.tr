/// <reference types="node" />
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Adres sayfanın kalıbına uyuyor mu: matchesPage('/app/x/[id]', '/app/x/5') → true. Parametreli segmentler ([id], [[opt]],
 * [...rest]) src/lib/server/routes.ts'teki gibi herhangi bir (tek) değerle eşleşir.
 */
export function matchesPage(page: string, href: string): boolean {
	const pattern = page.split('/').filter(Boolean);
	const segments = href.split('/').filter(Boolean);
	return pattern.length === segments.length && pattern.every((part, i) => part === segments[i] || isParam(part));
}
const isParam = (segment: string) => /^\[.+\]$/.test(segment);

/** Sayfanın adresinde parametre var mı ('/app/x/[id]') */
export const hasParam = (page: string) => page.split('/').some(isParam);

/** Adresin bir +page.svelte'si var mı: '/app/data-table' → src/routes/(app)/app/data-table/+page.svelte */
export const pageExists = (href: string) => listPages('src/routes').some((page) => matchesPage(page, href));

/** Klasördeki tüm sayfaların adresleri ((group) segmentleri atılır): listPages('src/routes/(app)') → ['/app', …] */
export function listPages(dir: string, prefix = ''): string[] {
	const pages = existsSync(join(dir, '+page.svelte')) ? [prefix || '/'] : [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue;
		const segment = /^\(.+\)$/.test(entry.name) ? '' : `/${entry.name}`;
		pages.push(...listPages(join(dir, entry.name), prefix + segment));
	}
	return pages;
}
