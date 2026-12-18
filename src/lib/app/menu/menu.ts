import { t } from '#lib/app/localization/index.js';
import type { IconKey } from '#lib/components/icons/index.js';
import { buildAccessMenu, resourceTrail, type Access, type AclResource } from '#lib/app/acl/access.js';
import type { MenuNode } from './tree.js';

// Uygulama menüsü veritabanından gelir (acl_resources; getMyAccess → buildAccessMenu): kullanıcı yalnızca erişebildiği
// sayfaları ve altında böyle bir sayfa olan başlıkları görür. Kökler modüllerdir (soldaki ikon rayı), altındaki ağaç
// modülün menüsüdür. Düğüm id'si kaynak anahtarıdır (data_table.crud.simple), title kaynağın label'ı.
export type AppMenuNode = MenuNode<string, IconKey>;

/** Kullanıcının menüsü (ikon adları veritabanından gelir; tanımsız ikon boş görünür). */
export const buildAppMenu = (resources: readonly AclResource[], access: Access) => buildAccessMenu(resources, access) as AppMenuNode[];

/** Menü başlığı: çeviri dosyasında 'menu.' + anahtar varsa o, yoksa kaynağın label'ı (yeni eklenen kaynaklar). */
export const menuTitle = (node: Pick<AppMenuNode, 'id' | 'title'>) => t(`menu.${node.id}`, undefined, node.title);

/**
 * Adresin sayfa başlığı, seçili dilde (menü ve konum çubuğuyla aynı ad). Bölümün "Giriş" sayfasında (anahtarı .intro ile
 * biter) bölümün adı: "Giriş" yerine "Ayarlar". Kaynak yoksa ''. Kullanan: Page.Header.Title, DataTable'ın dosya adı.
 */
export function pageTitle(resources: readonly AclResource[], pathname: string): string {
	const trail = resourceTrail(resources, pathname);
	const r = trail.at(-1)?.key.endsWith('.intro') && trail.length > 1 ? trail.at(-2) : trail.at(-1);
	return r ? menuTitle({ id: r.key, title: r.label }) : '';
}
