import { test, expect } from '@playwright/test';
import { pageExists, listPages, matchesPage, hasParam } from './helpers/routes.ts';
import { INITIAL_KEYS, INITIAL_PAGES } from './helpers/initial-acl.ts';
import {
	resolvePermissions,
	findPageResource,
	canAccessPage,
	buildAccessMenu,
	type AclResource,
	type AclPermission,
	type AclAction
} from '../../src/lib/app/acl/access.ts';
import { tr } from '../../src/lib/app/localization/translations/tr.ts';
import { en } from '../../src/lib/app/localization/translations/en.ts';

// Yetki verisi (acl_*): PocketBase'den demo kullanıcının oturumuyla okunur (geliştirme veritabanı).
const PB = process.env.PB_TEST_URL ?? `http://localhost:${process.env.PB_PORT ?? '8099'}`;

type Item = Record<string, unknown> & { id: string };
async function login() {
	return (await loginWithRecord()).token;
}
async function loginWithRecord() {
	const res = await fetch(`${PB}/api/collections/sys_users/auth-with-password?expand=role`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ identity: 'demo@slc.tr', password: 'SLc1234567' })
	});
	expect(res.ok).toBe(true);
	return (await res.json()) as { token: string; record: Item & { expand?: { role?: Item[] } } };
}
async function all(token: string, collection: string): Promise<Item[]> {
	const res = await fetch(`${PB}/api/collections/${collection}/records?perPage=500`, { headers: { Authorization: token } });
	expect(res.ok).toBe(true);
	return ((await res.json()) as { items: Item[] }).items;
}

const ADMIN_ONLY: Record<string, string[]> = {
	'settings.acl.permissions': ['update'],
	'settings.acl.resources': ['create', 'update', 'delete'],
	'settings.acl.actions': ['create', 'update', 'delete'],
	'settings.accounts.users': ['create', 'update', 'delete'],
	'settings.accounts.roles': ['create', 'update', 'delete'],
	'settings.system.application': ['update'], // demo güncellemesin (1757107394_initial_acl → RULES)
	'app.notifications.remove_all': ['access'], // kimseye verilmez: yalnızca system ve developer (her şeye izinli)
	'demo.seed': ['access'] // kimseye verilmez: developer/system rolleri her şeye izinli
};

test('yetki verisi: kaynaklar tutarlı, bağlantıların sayfası var, başlangıç kaynakları ve işlemleri herkese açık (bugünkü davranış)', async () => {
	const token = await login();
	const [actions, resources, permissions] = await Promise.all([all(token, 'acl_actions'), all(token, 'acl_resources'), all(token, 'acl_permissions')]);
	const access = actions.find((a) => a.key === 'access');
	expect(access).toBeTruthy();

	// Başlangıç kaynaklarının hepsi veritabanında: anahtarı değişen ya da silinen kaynak aşağıdaki izin denetiminden sessizce çıkmasın
	const keys = new Set(resources.map((r) => String(r.key)));
	expect([...INITIAL_KEYS].filter((key) => !keys.has(key))).toEqual([]);

	// Yapı: bütün kaynaklarda (bu depoyu temel alan uygulamaların eklediklerinde de)
	const byId = new Map(resources.map((r) => [r.id, r]));
	for (const r of resources) {
		const key = String(r.key);
		if (r.parent) expect(byId.has(String(r.parent)), `${key}: üst kayıt`).toBe(true);
		if (r.kind === 'group') expect(r.href, `${key}: grubun href'i olmaz`).toBe('');
		if (r.href) {
			expect(pageExists(String(r.href)), `${key}: ${r.href} sayfası`).toBe(true);
			expect(r.actions as string[], `${key}: access işlemi`).toContain(access!.id);
		}
		// search_label label'dan üretilmiş (hook / tohum)
		expect(r.search_label).toBe(String(r.label).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ı/g, 'i'));

		// İzinler: yalnızca başlangıç kaynaklarında (ek modüllerin izinleri kendi uygulamasına aittir).
		// Herkes → kaynağın tanımlı her işlemi (1757107394_initial_acl). İstisna: yönetim ekranlarında yazma yalnızca
		// yönetici rollerinde; demo verisi (demo.seed) kimsede (RULES)
		if (!INITIAL_KEYS.has(key)) continue;
		for (const actionId of r.actions as string[]) {
			const actionKey = actions.find((a) => a.id === actionId)?.key;
			if (ADMIN_ONLY[key]?.includes(String(actionKey))) {
				expect(
					permissions.some((p) => p.resource === r.id && p.action === actionId && !p.role && !p.user),
					`${key}: Herkes → ${actionKey} olmamalı (yalnızca yönetici)`
				).toBe(false);
				continue;
			}
			const everyone = permissions.find((p) => p.resource === r.id && p.action === actionId && !p.role && !p.user);
			expect(everyone?.effect, `${key}: Herkes → ${actions.find((a) => a.id === actionId)?.key}`).toBe('allow');
		}
	}
	expect(resources.filter((r) => r.kind === 'feature').map((r) => r.key)).toEqual(expect.arrayContaining(['app.language']));

	// Menü: kökler ikonlu modül; başlık çevirisi 'menu.' + key (yoksa label gösterilir: başlangıç verisinde hepsi var)
	const menu = resources.filter((r) => r.kind !== 'feature');
	for (const r of menu) if (!r.parent) expect(r.icon, `${r.key}: modül ikonu`).toBeTruthy();
	// Özellikler de (yetki ekranında aynı çeviriyle görünür)
	const missing = (dict: Record<string, string>) => resources.map((r) => `menu.${r.key}`).filter((k) => !(k in dict));
	expect(missing(tr)).toEqual([]);
	expect(missing(en)).toEqual([]);
});

test('yetki verisi: normal kullanıcı okur ama yazamaz; oturumsuz hiçbir şey göremez', async () => {
	const token = await login();
	const res = await fetch(`${PB}/api/collections/acl_actions/records`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Authorization: token },
		body: JSON.stringify({ key: 'yetkisiz', label: 'Yetkisiz' })
	});
	// Yazabildiyse (ör. demo kullanıcıya yönetici rolü verilmişse) kayıt hemen silinir: veritabanında iz kalmasın
	if (res.ok) {
		const { id } = (await res.json()) as { id: string };
		await fetch(`${PB}/api/collections/acl_actions/records/${id}`, { method: 'DELETE', headers: { Authorization: token } });
	}
	expect(res.ok, 'demo kullanıcı yetki verisi yazamamalı (yönetici rolü verilmiş olabilir)').toBe(false);
	const anonymous = await fetch(`${PB}/api/collections/acl_resources/records`);
	expect(((await anonymous.json()) as { totalItems: number }).totalItems).toBe(0);
});

test('gerçek veri: (app) altındaki her sayfa bir kaynakla eşleşir (sıkı koruma); demo kullanıcı başlangıç sayfalarının hepsine erişir, menüsü tam', async () => {
	const { token, record } = await loginWithRecord();
	const [actions, resources, permissions] = await Promise.all([all(token, 'acl_actions'), all(token, 'acl_resources'), all(token, 'acl_permissions')]);
	const roles = (record.expand?.role ?? []).map((r) => ({ id: r.id, type: String(r.type), status: String(r.status) }));
	expect(roles.length).toBeGreaterThan(0);

	const access = resolvePermissions({
		subject: { id: record.id, roles },
		actions: actions as unknown as AclAction[],
		resources: resources as unknown as AclResource[],
		permissions: permissions as unknown as AclPermission[]
	});
	const pages = listPages('src/routes/(app)');
	expect(pages.length).toBeGreaterThan(20);
	// Parametreli sayfanın ('/app/x/[table]') her değeri ayrı bir kaynak olabilir (/app/x/a, /app/x/b): kalıba uyan etkin bir
	// kaynak yeter. Kendi sabit sayfası olan adres (/app/x/new) sayılmaz: SvelteKit onda parametreli sayfayı açmaz.
	const hasValueResource = (page: string) =>
		hasParam(page) && resources.some((r) => r.active && r.href && !pages.includes(String(r.href)) && matchesPage(page, String(r.href)));
	for (const path of pages) {
		const found = findPageResource(resources as unknown as AclResource[], path) !== undefined || hasValueResource(path);
		expect(found, `${path}: kaynak yok`).toBe(true);
	}
	// Erişim: bu deponun sayfalarında (ek modüllerin sayfaları demo kullanıcıya kapalı olabilir)
	expect(INITIAL_PAGES.length).toBeGreaterThan(20);
	for (const path of INITIAL_PAGES) {
		expect(pages, `${path}: sayfası yok`).toContain(path);
		expect(canAccessPage(resources as unknown as AclResource[], access, path), `${path}: erişim`).toBe(true);
	}
	// Menü: beş modül de var (hiçbiri budanmamış) ve sıraları bu; araya ek modül girebilir
	const modules = ['home', 'data_table', 'logs', 'developments', 'settings'];
	const menu = buildAccessMenu(resources as unknown as AclResource[], access).map((n) => n.id);
	expect(menu.filter((id) => modules.includes(id))).toEqual(modules);
});
