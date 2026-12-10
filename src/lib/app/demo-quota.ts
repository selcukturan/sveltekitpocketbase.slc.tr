import { browser } from '$app/env';
import { t } from '#lib/app/localization/index.js';
import { getMyAccess } from '#lib/remotes/acl.remote.js';
import { isDemoUser } from '#lib/app/acl/access.js';

// Demo kullanıcısına günlük sınır (silme, bildirim gönderme, form girişi). Demo hesabı tüm ziyaretçilerde ortak olduğu
// için sayaç sunucuda değil tarayıcıda tutulur (localStorage): her ziyaretçinin kendi hakkı olur. Güvenlik değildir
// (depolama temizlenince sıfırlanır); demoda kibar bir sınırdır. Demo olmayan kullanıcıda hiçbir şey yapmaz.
//
// Kullanım: işlemden önce `await demoQuota.allows(kind)`; false ise işlem yapılmaz, çağıran mesajı gösterir
// (ör. toaster.error(null, demoQuota.message())). Başarılı işlemden sonra `demoQuota.use(kind)`; başarısız işlem hak harcamaz.
// Bağlı olduğu yerler: createRowDelete (tüm tablo silmeleri), createFormSave({ demoQuota }) (bildirim ve form sayfaları).

export type DemoQuotaKind = 'delete' | 'notify' | 'form';
export const DEMO_DAILY_LIMIT = 5;
const KEY = 'slc-demo-quota';

type Stored = { day: string; counts: Partial<Record<DemoQuotaKind, number>> };

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, yerel gün

function read(): Stored {
	try {
		const stored = JSON.parse(localStorage.getItem(KEY) ?? '') as Stored;
		if (stored?.day === today() && stored.counts) return stored;
	} catch {
		// yok ya da bozuk: yeni gün
	}
	return { day: today(), counts: {} };
}

async function isDemo() {
	if (!browser) return false;
	try {
		return isDemoUser((await getMyAccess()).roles);
	} catch {
		return false;
	}
}

export const demoQuota = {
	/** Bugün hakkı kaldı mı (demo değilse her zaman true). */
	allows: async (kind: DemoQuotaKind) => !(await isDemo()) || (read().counts[kind] ?? 0) < DEMO_DAILY_LIMIT,
	/** Başarılı işlemden sonra bir hak harcar (demo değilse bir şey yapmaz). */
	use: async (kind: DemoQuotaKind) => {
		if (!(await isDemo())) return;
		const stored = read();
		stored.counts[kind] = (stored.counts[kind] ?? 0) + 1;
		try {
			localStorage.setItem(KEY, JSON.stringify(stored));
		} catch {
			// depolama engelli ya da dolu (gizli pencere vb.): sayaç tutulamaz, işlem etkilenmez
		}
	},
	/** Sınır dolunca gösterilecek mesaj (seçili dilde). */
	message: () => t('demo_limit_reached', { limit: DEMO_DAILY_LIMIT })
};
