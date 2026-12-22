/// <reference path="../pb_data/types.d.ts" />
/**
 * Yetki sisteminin başlangıç verisi: işlemler, kaynaklar (menü ağacı ve uygulama özellikleri) ve izinler.
 * - Menü başlıkları çeviri dosyasından gelir ('menu.' + key); buradaki label yetki ekranı ve arama içindir.
 * - Alt menüsü olan modüllerin ve grupların href'i ve işlemi yoktur: görünürlükleri alttaki sayfalardan gelir.
 * - İzinler: varsayılan olarak Herkes her kaynağın her işlemine izinli (demo). İstisnalar RULES'ta: yazma işlemleri
 *   (uygulama ayarları, kullanıcılar, roller, yetki ekranları) yönetici rollerine; demo.seed ve bildirimlerde "tümünü
 *   kaldır" kimseye verilmez (developer/system rolleri her şeye zaten izinli). Kullanıcılar ve Roller'de Herkes yalnızca
 *   erişir ve görür; PocketBase kuralı gereği yönetici olmayan kullanıcı yalnızca kendini görür.
 * - search_label ve izin label'ı pb_hooks'ta da üretilir; burada açıkça yazılır (migration sırasında hook'a güvenmemek için).
 */
const normalize = (value) =>
	String(value ?? '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/ı/g, 'i');

// [key, label, sort]
const ACTIONS = [
	['access', 'Erişim', 10],
	['list', 'Listeleme', 20],
	['view', 'Görüntüleme', 30],
	['create', 'Oluşturma', 40],
	['update', 'Güncelleme', 50],
	['delete', 'Silme', 60],
	['export', 'Dışa aktarma', 70]
];

const CRUD = ['access', 'list', 'view', 'create', 'update', 'delete', 'export'];
const EDIT = ['access', 'view', 'create', 'update', 'delete'];
const P = 'file_symlink';
const DT = '/app/data-table';
const DEV = '/app/developments';

// [key, parentKey, kind, label, icon, href, sort, actions?] — üst kayıt önce gelir. actions verilmezse: sayfa ve
// özelliklerde ['access'], grup ve alt menülü modüllerde yok.
const RESOURCES = [
	['home', null, 'module', 'Ana Sayfa', 'home', '/app', 10],

	['data_table', null, 'module', 'Veri Tablosu', 'data_table', '', 20],
	['data_table.intro', 'data_table', 'page', 'Giriş', P, DT, 10],
	['data_table.crud', 'data_table', 'group', 'CRUD', '', '', 20],
	['data_table.crud.intro', 'data_table.crud', 'page', 'Giriş', P, `${DT}/crud`, 10],
	['data_table.crud.simple', 'data_table.crud', 'page', 'Basit CRUD', P, `${DT}/crud/simple`, 20, CRUD],
	['data_table.demos', 'data_table', 'group', 'Demolar', '', '', 30],
	['data_table.demos.intro', 'data_table.demos', 'page', 'Giriş', P, `${DT}/demos`, 10],
	['data_table.demos.basic', 'data_table.demos', 'page', 'Temel Kullanım', P, `${DT}/demos/basic`, 20],
	['data_table.demos.columns', 'data_table.demos', 'page', 'Kolonlar', P, `${DT}/demos/columns`, 30],
	['data_table.demos.flexible_width', 'data_table.demos', 'page', 'Esnek Genişlik', P, `${DT}/demos/flexible-width`, 40],
	['data_table.demos.sorting', 'data_table.demos', 'page', 'Sıralama ve Sayfalama', P, `${DT}/demos/sorting`, 50],
	['data_table.demos.filters', 'data_table.demos', 'page', 'Filtreler', P, `${DT}/demos/filters`, 60],
	['data_table.demos.selection', 'data_table.demos', 'page', 'Seçim', P, `${DT}/demos/selection`, 70],
	['data_table.demos.keyboard', 'data_table.demos', 'page', 'Klavye ve Kopyalama', P, `${DT}/demos/keyboard`, 80],
	['data_table.demos.cell_edit', 'data_table.demos', 'page', 'Hücre Düzenleme', P, `${DT}/demos/cell-edit`, 90],
	['data_table.demos.row_actions', 'data_table.demos', 'page', 'Satır Eylemleri', P, `${DT}/demos/row-actions`, 100],
	['data_table.demos.footer', 'data_table.demos', 'page', 'Footer', P, `${DT}/demos/footer`, 110],
	['data_table.demos.appearance', 'data_table.demos', 'page', 'Görünüm', P, `${DT}/demos/appearance`, 120],
	['data_table.demos.snippets', 'data_table.demos', 'page', "Snippet'ler", P, `${DT}/demos/snippets`, 130],
	['data_table.demos.events', 'data_table.demos', 'page', 'Olaylar', P, `${DT}/demos/events`, 140],
	['data_table.demos.api', 'data_table.demos', 'page', 'Dışarıdan Erişim', P, `${DT}/demos/api`, 150],

	['logs', null, 'module', 'Kayıtlar', 'chart_spline', '/app/logs', 40],

	['developments', null, 'module', 'Geliştirme', 'square_code', '', 50],
	['developments.intro', 'developments', 'page', 'Giriş', P, DEV, 10],
	['developments.components', 'developments', 'group', 'Bileşenler', '', '', 20],
	['developments.components.intro', 'developments.components', 'page', 'Giriş', P, `${DEV}/components`, 10],
	['developments.components.icons', 'developments.components', 'page', 'İkonlar', P, `${DEV}/components/icons`, 20],
	['developments.components.colors', 'developments.components', 'page', 'Renkler', P, `${DEV}/components/colors`, 30],
	['developments.components.inputs', 'developments.components', 'page', 'Girdiler', P, `${DEV}/components/inputs`, 40],
	['developments.components.form', 'developments.components', 'page', 'Form', P, `${DEV}/components/form`, 50],
	['developments.components.notifications', 'developments.components', 'page', 'Bildirimler', P, `${DEV}/components/notifications`, 60],
	['developments.components.toast', 'developments.components', 'page', 'Toast', P, `${DEV}/components/toast`, 70],
	['developments.components.confirmation', 'developments.components', 'page', 'Onay Penceresi', P, `${DEV}/components/confirmation`, 80],
	['developments.components.drawer', 'developments.components', 'page', 'Drawer', P, `${DEV}/components/drawer`, 90],
	['developments.components.drawer_form', 'developments.components', 'page', 'Drawer Form', P, `${DEV}/components/drawer-form`, 95],
	['developments.components.toggler', 'developments.components', 'page', 'Toggler', P, `${DEV}/components/toggler`, 100],
	['developments.components.tooltip', 'developments.components', 'page', 'İpucu', P, `${DEV}/components/tooltip`, 110],
	['developments.components.pagination', 'developments.components', 'page', 'Sayfalama', P, `${DEV}/components/pagination`, 120],
	// Ağaç Örneği: dört seviye iç içe grup (menü ağacının derin görünümü; test: menu-tree-deep.spec.ts)
	['developments.tree', 'developments', 'group', 'Ağaç Örneği', '', '', 30],
	['developments.tree.intro', 'developments.tree', 'page', 'Giriş', P, `${DEV}/tree`, 10],
	['developments.tree.example', 'developments.tree', 'page', 'Örnek Sayfa (1)', P, `${DEV}/tree/example`, 20],
	['developments.tree.l2', 'developments.tree', 'group', 'Seviye 2', '', '', 30],
	['developments.tree.l2.intro', 'developments.tree.l2', 'page', 'Giriş', P, `${DEV}/tree/l2`, 10],
	['developments.tree.l2.example', 'developments.tree.l2', 'page', 'Örnek Sayfa (2)', P, `${DEV}/tree/l2/example`, 20],
	['developments.tree.l2.l3', 'developments.tree.l2', 'group', 'Seviye 3', '', '', 30],
	['developments.tree.l2.l3.intro', 'developments.tree.l2.l3', 'page', 'Giriş', P, `${DEV}/tree/l2/l3`, 10],
	['developments.tree.l2.l3.example', 'developments.tree.l2.l3', 'page', 'Örnek Sayfa (3)', P, `${DEV}/tree/l2/l3/example`, 20],
	['developments.tree.l2.l3.l4', 'developments.tree.l2.l3', 'group', 'Seviye 4', '', '', 30],
	['developments.tree.l2.l3.l4.intro', 'developments.tree.l2.l3.l4', 'page', 'Giriş', P, `${DEV}/tree/l2/l3/l4`, 10],
	['developments.tree.l2.l3.l4.a', 'developments.tree.l2.l3.l4', 'page', 'Sayfa A', P, `${DEV}/tree/l2/l3/l4/a`, 20],
	['developments.tree.l2.l3.l4.b', 'developments.tree.l2.l3.l4', 'page', 'Sayfa B', P, `${DEV}/tree/l2/l3/l4/b`, 30],

	['settings', null, 'module', 'Ayarlar', 'settings', '', 60],
	['settings.intro', 'settings', 'page', 'Giriş', P, '/app/settings', 10],
	['settings.system', 'settings', 'group', 'Sistem', '', '', 20],
	['settings.system.intro', 'settings.system', 'page', 'Giriş', P, '/app/settings/system', 10],
	['settings.system.application', 'settings.system', 'page', 'Uygulama', P, '/app/settings/system/application', 20, ['access', 'view', 'update']],
	['settings.accounts', 'settings', 'group', 'Kullanıcılar ve Roller', '', '', 25],
	['settings.accounts.intro', 'settings.accounts', 'page', 'Giriş', P, '/app/settings/accounts', 10],
	['settings.accounts.users', 'settings.accounts', 'page', 'Kullanıcılar', P, '/app/settings/accounts/users', 20, EDIT],
	['settings.accounts.roles', 'settings.accounts', 'page', 'Roller', P, '/app/settings/accounts/roles', 30, EDIT],
	['settings.acl', 'settings', 'group', 'Yetkiler', '', '', 30],
	['settings.acl.intro', 'settings.acl', 'page', 'Giriş', P, '/app/settings/acl', 10],
	['settings.acl.permissions', 'settings.acl', 'page', 'İzinler', P, '/app/settings/acl/permissions', 20, ['access', 'view', 'update']],
	['settings.acl.resources', 'settings.acl', 'page', 'Kaynaklar', P, '/app/settings/acl/resources', 30, EDIT],
	['settings.acl.actions', 'settings.acl', 'page', 'İşlemler', P, '/app/settings/acl/actions', 40, EDIT],

	// Uygulama özellikleri (menüde görünmez)
	['app.language', null, 'feature', 'Dil seçimi', '', '', 900],
	['app.notifications', null, 'feature', 'Bildirimler', '', '', 910],
	['app.notifications.remove_all', null, 'feature', 'Bildirimler: tümünü kaldır', '', '', 915],
	['app.refresh', null, 'feature', 'Yenile', '', '', 920],
	['demo.seed', null, 'feature', 'Demo verisi: 10.000 kayıt ekleme', '', '', 930]
];

// İzin istisnaları: everyone (Herkes) ve admins (admin, superadmin rolleri) için işlemler. Listede olmayan kaynakta
// Herkes tüm işlemlere izinli.
const ADMIN_ROLES = ['admin', 'superadmin'];
const RULES = {
	'settings.system.application': { everyone: ['access', 'view'], admins: ['update'] },
	'settings.accounts.users': { everyone: ['access', 'view'], admins: ['create', 'update', 'delete'] },
	'settings.accounts.roles': { everyone: ['access', 'view'], admins: ['create', 'update', 'delete'] },
	'settings.acl.permissions': { everyone: ['access', 'view'], admins: ['update'] },
	'settings.acl.resources': { everyone: ['access', 'view'], admins: ['create', 'update', 'delete'] },
	'settings.acl.actions': { everyone: ['access', 'view'], admins: ['create', 'update', 'delete'] },
	'app.notifications.remove_all': { everyone: [], admins: [] },
	'demo.seed': { everyone: [], admins: [] }
};

migrate(
	(app) => {
		const actionsCol = app.findCollectionByNameOrId('acl_actions');
		const resourcesCol = app.findCollectionByNameOrId('acl_resources');
		const permissionsCol = app.findCollectionByNameOrId('acl_permissions');
		const adminRoles = app.findAllRecords('acl_roles').filter((role) => ADMIN_ROLES.includes(role.get('type')));

		const actions = {};
		for (const [key, label, sort] of ACTIONS) {
			const record = new Record(actionsCol, { key, label, search_label: normalize(label), sort });
			app.save(record);
			actions[key] = record;
		}

		const resourceIds = {};
		for (const [key, parentKey, kind, label, icon, href, sort, list] of RESOURCES) {
			const keys = list ?? (href || kind === 'feature' ? ['access'] : []);
			const resource = new Record(resourcesCol, {
				key,
				label,
				search_label: normalize(label),
				kind,
				icon,
				href,
				match: href ? 'exact' : '',
				sort,
				active: true,
				hidden: false,
				parent: parentKey ? resourceIds[parentKey] : '',
				actions: keys.map((k) => actions[k].id)
			});
			app.save(resource);
			resourceIds[key] = resource.id;

			const allow = (actionKey, role) => {
				const permissionLabel = `${role ? role.get('label') : 'Herkes'} · ${label} · ${actions[actionKey].get('label')}`;
				app.save(
					new Record(permissionsCol, {
						resource: resource.id,
						action: actions[actionKey].id,
						role: role ? role.id : '',
						user: '',
						effect: 'allow',
						label: permissionLabel,
						search_label: normalize(permissionLabel)
					})
				);
			};
			const rule = RULES[key] ?? { everyone: keys, admins: [] };
			for (const actionKey of rule.everyone) allow(actionKey);
			for (const role of adminRoles) for (const actionKey of rule.admins) allow(actionKey, role);
		}
	},
	(app) => {
		// Kaynaklar silinince izinleri de silinir (cascade). Çocuklar önce: üst kayıt silinemez.
		for (const [key] of [...RESOURCES].reverse()) {
			try {
				app.delete(app.findFirstRecordByData('acl_resources', 'key', key));
			} catch {
				// zaten silinmiş
			}
		}
		for (const [key] of ACTIONS) {
			try {
				app.delete(app.findFirstRecordByData('acl_actions', 'key', key));
			} catch {
				// zaten silinmiş
			}
		}
	}
);
