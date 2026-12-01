/// <reference path="../pb_data/types.d.ts" />
/**
 * Geliştirme → Ağaç Örneği: dört seviye iç içe grup (menü ağacının derin görünümünü denemek için; test:
 * tests/e2e/menu-tree-deep.spec.ts). Her grupta bir giriş sayfası (bölüm dizini) ve bir örnek sayfa, en derinde iki sayfa.
 * Her adresin kendi +page.svelte dosyası var (ortak bileşen: developments/tree/TreeDemo.svelte). Herkes → access.
 * Menü başlıkları çeviri dosyasından gelir (menu.<key>); buradaki label yetki ekranı ve arama içindir.
 */
const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

const P = 'file_symlink';
const BASE = '/app/developments/tree';

// [key, parentKey, kind, label, href, sort] — üst kayıt önce gelir
const RESOURCES = [
	['developments.tree', 'developments', 'group', 'Ağaç Örneği', '', 30],
	['developments.tree.intro', 'developments.tree', 'page', 'Giriş', BASE, 10],
	['developments.tree.example', 'developments.tree', 'page', 'Örnek Sayfa (1)', `${BASE}/example`, 20],
	['developments.tree.l2', 'developments.tree', 'group', 'Seviye 2', '', 30],
	['developments.tree.l2.intro', 'developments.tree.l2', 'page', 'Giriş', `${BASE}/l2`, 10],
	['developments.tree.l2.example', 'developments.tree.l2', 'page', 'Örnek Sayfa (2)', `${BASE}/l2/example`, 20],
	['developments.tree.l2.l3', 'developments.tree.l2', 'group', 'Seviye 3', '', 30],
	['developments.tree.l2.l3.intro', 'developments.tree.l2.l3', 'page', 'Giriş', `${BASE}/l2/l3`, 10],
	['developments.tree.l2.l3.example', 'developments.tree.l2.l3', 'page', 'Örnek Sayfa (3)', `${BASE}/l2/l3/example`, 20],
	['developments.tree.l2.l3.l4', 'developments.tree.l2.l3', 'group', 'Seviye 4', '', 30],
	['developments.tree.l2.l3.l4.intro', 'developments.tree.l2.l3.l4', 'page', 'Giriş', `${BASE}/l2/l3/l4`, 10],
	['developments.tree.l2.l3.l4.a', 'developments.tree.l2.l3.l4', 'page', 'Sayfa A', `${BASE}/l2/l3/l4/a`, 20],
	['developments.tree.l2.l3.l4.b', 'developments.tree.l2.l3.l4', 'page', 'Sayfa B', `${BASE}/l2/l3/l4/b`, 30]
];

migrate(
	(app) => {
		const access = app.findFirstRecordByData('acl_actions', 'key', 'access');
		const resources = app.findCollectionByNameOrId('acl_resources');
		const permissions = app.findCollectionByNameOrId('acl_permissions');
		const ids = {};
		for (const [key, parentKey, kind, label, href, sort] of RESOURCES) {
			ids[parentKey] ??= app.findFirstRecordByData('acl_resources', 'key', parentKey).id;
			try {
				ids[key] = app.findFirstRecordByData('acl_resources', 'key', key).id;
				continue; // zaten var
			} catch {
				// yok: eklenir
			}
			const isPage = kind === 'page';
			const record = new Record(resources, {
				key,
				label,
				search_label: normalize(label),
				kind,
				icon: isPage ? P : '',
				href,
				match: isPage ? 'exact' : '',
				sort,
				active: true,
				hidden: false,
				parent: ids[parentKey],
				actions: isPage ? [access.id] : [] // grupta işlem yok (görünürlük alttaki sayfalardan)
			});
			app.save(record);
			ids[key] = record.id;
			if (!isPage) continue;
			const permissionLabel = `Herkes · ${label} · ${access.get('label')}`;
			app.save(
				new Record(permissions, {
					resource: record.id,
					action: access.id,
					role: '',
					user: '',
					effect: 'allow',
					label: permissionLabel,
					search_label: normalize(permissionLabel)
				})
			);
		}
	},
	(app) => {
		// Çocuklar önce: üst kayıt silinemez. İzinler cascade ile silinir.
		for (const [key] of [...RESOURCES].reverse()) {
			try {
				app.delete(app.findFirstRecordByData('acl_resources', 'key', key));
			} catch {
				// zaten silinmiş
			}
		}
	}
);
