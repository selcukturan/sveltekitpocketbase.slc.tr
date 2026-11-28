/// <reference path="../pb_data/types.d.ts" />
/**
 * Geliştirme → Bileşenler yeniden düzenlendi (alpha.251):
 * - Kaldırılan sayfalar: Remote Functions, Ağaç (Taslak). İzinleri cascade ile silinir.
 * - Adres düzeltmeleri (sayfa adı ile adres aynı): select → inputs, empty → toggler, link-routing → pagination;
 *   İkonlar grubun kökünden /components/icons'a; Form (SLC) → Form (anahtar developments.components.form).
 * - Yeni sayfalar: Bileşenler girişi (/app/developments/components, bölüm dizini) ve Renkler (anlamsal renkler + palet).
 *   Herkes → access (diğer geliştirme sayfaları gibi).
 * Menü başlıkları çeviri dosyasından gelir (menu.<key>); buradaki label yetki ekranı ve arama içindir.
 */
const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

const P = 'file_symlink';
const BASE = '/app/developments/components';

// Var olan sayfalar: [key, yeni key, yeni label, yeni href, yeni sort] ↔ eski değerler (geri alma için)
const MOVES = [
	['developments.components.icons', 'developments.components.icons', 'İkonlar', `${BASE}/icons`, 20, 'İkonlar', BASE, 10],
	['developments.components.inputs', 'developments.components.inputs', 'Girdiler', `${BASE}/inputs`, 40, 'Girdiler', `${BASE}/select`, 80],
	['developments.components.form_slc', 'developments.components.form', 'Form', `${BASE}/form`, 50, 'Form (SLC)', `${BASE}/form-slc`, 30],
	[
		'developments.components.notifications',
		'developments.components.notifications',
		'Bildirimler',
		`${BASE}/notifications`,
		60,
		'Bildirimler',
		`${BASE}/notifications`,
		20
	],
	['developments.components.toast', 'developments.components.toast', 'Toast', `${BASE}/toast`, 70, 'Toast', `${BASE}/toast`, 50],
	[
		'developments.components.confirmation',
		'developments.components.confirmation',
		'Onay Penceresi',
		`${BASE}/confirmation`,
		80,
		'Onay Penceresi',
		`${BASE}/confirmation`,
		60
	],
	['developments.components.drawer', 'developments.components.drawer', 'Drawer', `${BASE}/drawer`, 90, 'Drawer Panel', `${BASE}/drawer`, 70],
	['developments.components.toggler', 'developments.components.toggler', 'Toggler', `${BASE}/toggler`, 100, 'Toggler', `${BASE}/empty`, 110],
	['developments.components.tooltip', 'developments.components.tooltip', 'İpucu', `${BASE}/tooltip`, 110, 'İpucu (Tooltip)', `${BASE}/tooltip`, 40],
	['developments.components.pagination', 'developments.components.pagination', 'Sayfalama', `${BASE}/pagination`, 120, 'Sayfalama', `${BASE}/link-routing`, 100]
];

// Yeni sayfalar: [key, label, href, sort]
const ADDED = [
	['developments.components.intro', 'Giriş', BASE, 10],
	['developments.components.colors', 'Renkler', `${BASE}/colors`, 30]
];

// Kaldırılan sayfalar: [key, label, href, sort] (geri alma için)
const REMOVED = [
	['developments.components.remote', 'Remote Functions', `${BASE}/remote-functions`, 90],
	['developments.components.tree', 'Ağaç (Taslak)', `${BASE}/tree`, 120]
];

/** Sayfa kaynağı + Herkes → access izni */
function addPage(app, parentId, [key, label, href, sort]) {
	const access = app.findFirstRecordByData('acl_actions', 'key', 'access');
	const resource = new Record(app.findCollectionByNameOrId('acl_resources'), {
		key,
		label,
		search_label: normalize(label),
		kind: 'page',
		icon: P,
		href,
		match: 'exact',
		sort,
		active: true,
		hidden: false,
		parent: parentId,
		actions: [access.id]
	});
	app.save(resource);
	const permissionLabel = `Herkes · ${label} · ${access.get('label')}`;
	app.save(
		new Record(app.findCollectionByNameOrId('acl_permissions'), {
			resource: resource.id,
			action: access.id,
			role: '',
			user: '',
			effect: 'allow',
			label: permissionLabel,
			search_label: normalize(permissionLabel)
		})
	);
}

function removePage(app, key) {
	try {
		app.delete(app.findFirstRecordByData('acl_resources', 'key', key)); // izinleri cascade ile silinir
	} catch {
		// zaten silinmiş
	}
}

function move(app, fromKey, toKey, label, href, sort) {
	const record = app.findFirstRecordByData('acl_resources', 'key', fromKey);
	record.set('key', toKey);
	record.set('label', label);
	record.set('search_label', normalize(label));
	record.set('href', href);
	record.set('sort', sort);
	app.save(record);
}

migrate(
	(app) => {
		const parent = app.findFirstRecordByData('acl_resources', 'key', 'developments.components');
		for (const [key] of REMOVED) removePage(app, key);
		// Önce İkonlar grubun kökünü boşaltır, sonra giriş sayfası o adrese gelir
		for (const [key, newKey, label, href, sort] of MOVES) move(app, key, newKey, label, href, sort);
		for (const page of ADDED) addPage(app, parent.id, page);
	},
	(app) => {
		const parent = app.findFirstRecordByData('acl_resources', 'key', 'developments.components');
		for (const [key] of ADDED) removePage(app, key);
		for (const [key, newKey, , , , label, href, sort] of MOVES) move(app, newKey, key, label, href, sort);
		for (const page of REMOVED) addPage(app, parent.id, page);
	}
);
