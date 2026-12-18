import { GITHUB_URL } from '#lib/app/features.js';

// Sayfa başlığındaki "Belge" ve "Kod" bağlantıları (Page.Header.Links). Anahtar sayfanın route id'si (page.route.id).
// Tabloda olmayan sayfada bağlantı görünmez (ör. loglar). Belgeler GitHub'da dil klasörlerinde aynı adla durur
// (docs/tr, docs/en); başlık bağlantıları dile göre farklıdır (eşleme: docs/ANCHORS.md).
// Kod bağlantısı sayfanın klasörüdür (route id'den), ayrıca yazılmaz.
type DocFile = 'README' | 'd00_core' | 'd01_datatable' | 'd02_layout' | 'd03_toast_tooltip';
type Lang = 'tr' | 'en';
export type PageDoc = { file?: DocFile; anchor?: Record<Lang, string> };

const datatable = (tr: string, en: string): PageDoc => ({ file: 'd01_datatable', anchor: { tr, en } });
const newCrud: PageDoc = { file: 'd00_core', anchor: { tr: 'yeni-bir-crud-sayfası-eklemek', en: 'adding-a-new-crud-page' } };
const navTree: PageDoc = { file: 'd02_layout', anchor: { tr: 'menü-ağacı-navtree', en: 'menu-tree-navtree' } };
const codeOnly: PageDoc = {};
const layout = (tr: string, en: string): PageDoc => ({ file: 'd02_layout', anchor: { tr, en } });
const acl = layout('yetki-sistemi', 'permission-system');
const accounts = layout('kullanıcılar-ve-roller', 'users-and-roles');
const appSettings = layout('uygulama-ayarları', 'application-settings');

const APP = '/(app)/app';
const pageDocs: Record<string, PageDoc> = {
	// Veri Tablosu
	[`${APP}/data-table`]: { file: 'd01_datatable' },
	[`${APP}/data-table/crud`]: newCrud,
	[`${APP}/data-table/crud/simple`]: newCrud,
	[`${APP}/data-table/demos`]: { file: 'd01_datatable' },
	[`${APP}/data-table/demos/basic`]: datatable('hızlı-başlangıç', 'quick-start'),
	[`${APP}/data-table/demos/columns`]: datatable('kolonlar', 'columns'),
	[`${APP}/data-table/demos/flexible-width`]: datatable('kolonlar', 'columns'),
	[`${APP}/data-table/demos/sorting`]: datatable('sıralama', 'sorting'),
	[`${APP}/data-table/demos/filters`]: datatable('filtreler-definefilters-filterbar', 'filters-definefilters-filterbar'),
	[`${APP}/data-table/demos/selection`]: datatable('satır-seçimi', 'row-selection'),
	[`${APP}/data-table/demos/keyboard`]: datatable('klavye-ve-fare', 'keyboard-and-mouse'),
	[`${APP}/data-table/demos/cell-edit`]: datatable('hücre-düzenleme', 'cell-editing'),
	[`${APP}/data-table/demos/row-actions`]: datatable('satır-silme-createrowdelete', 'row-deletion-createrowdelete'),
	[`${APP}/data-table/demos/footer`]: datatable('footer', 'footer'),
	[`${APP}/data-table/demos/appearance`]: datatable('görünüm-ve-kullanıcı-ayarları', 'appearance-and-user-settings'),
	[`${APP}/data-table/demos/snippets`]: datatable('renderın-tam-kontrolü-snippetler', 'full-render-control-snippets'),
	[`${APP}/data-table/demos/events`]: datatable('olaylar', 'events'),
	[`${APP}/data-table/demos/api`]: datatable('dışarıdan-erişim-bindthis', 'external-access-bindthis'),

	// Geliştirme
	[`${APP}/developments`]: { file: 'README' },
	[`${APP}/developments/components`]: { file: 'README' },
	[`${APP}/developments/components/colors`]: { file: 'd02_layout', anchor: { tr: 'renk-sistemi', en: 'color-system' } },
	[`${APP}/developments/components/toast`]: { file: 'd03_toast_tooltip', anchor: { tr: 'toast', en: 'toast' } },
	[`${APP}/developments/components/tooltip`]: { file: 'd03_toast_tooltip', anchor: { tr: 'tooltip', en: 'tooltip' } },
	[`${APP}/developments/components/form`]: {
		file: 'd00_core',
		anchor: { tr: 'form-sarmalayıcıları-form_inputs', en: 'form-wrappers-form_inputs' }
	},
	[`${APP}/developments/components/inputs`]: { file: 'd00_core', anchor: { tr: 'input-builderları', en: 'input-builders' } },
	[`${APP}/developments/components/notifications`]: codeOnly,
	[`${APP}/developments/components/confirmation`]: codeOnly,
	[`${APP}/developments/components/drawer`]: codeOnly,
	[`${APP}/developments/components/drawer-form`]: codeOnly,
	[`${APP}/developments/components/icons`]: codeOnly,
	[`${APP}/developments/components/pagination`]: codeOnly,
	[`${APP}/developments/components/toggler`]: codeOnly,
	[`${APP}/developments/tree`]: navTree,
	[`${APP}/developments/tree/example`]: navTree,
	[`${APP}/developments/tree/l2`]: navTree,
	[`${APP}/developments/tree/l2/example`]: navTree,
	[`${APP}/developments/tree/l2/l3`]: navTree,
	[`${APP}/developments/tree/l2/l3/example`]: navTree,
	[`${APP}/developments/tree/l2/l3/l4`]: navTree,
	[`${APP}/developments/tree/l2/l3/l4/a`]: navTree,
	[`${APP}/developments/tree/l2/l3/l4/b`]: navTree,

	// Ayarlar
	[`${APP}/settings`]: acl,
	[`${APP}/settings/accounts`]: accounts,
	[`${APP}/settings/accounts/users`]: accounts,
	[`${APP}/settings/accounts/roles`]: accounts,
	[`${APP}/settings/acl`]: acl,
	[`${APP}/settings/acl/permissions`]: layout('yetki-ekranı-3d', 'permissions-screen-3d'),
	[`${APP}/settings/acl/resources`]: layout('kaynak-ve-işlem-düzenleme-3e', 'resources-and-actions-management-3e'),
	[`${APP}/settings/acl/actions`]: layout('kaynak-ve-işlem-düzenleme-3e', 'resources-and-actions-management-3e'),
	[`${APP}/settings/system`]: appSettings,
	[`${APP}/settings/system/application`]: appSettings
};

export type PageLinks = { doc?: string; code: string };

// Sayfanın bağlantıları; tabloda yoksa null
export function pageLinks(routeId: string | null, lang: Lang): PageLinks | null {
	const entry = routeId ? pageDocs[routeId] : undefined;
	if (!entry) return null;
	const doc = entry.file && `${GITHUB_URL}/blob/main/docs/${lang}/${entry.file}.md${entry.anchor ? `#${entry.anchor[lang]}` : ''}`;
	return { doc, code: `${GITHUB_URL}/tree/main/src/routes${routeId}` };
}
