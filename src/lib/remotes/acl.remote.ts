import { query } from '$app/server';
import { getAcl, requireUser } from '#lib/server/acl.js';

// İstemcinin yetki bilgisi: kaynaklar (menü, sayfa eşleştirme) ve etkin izinler. Menü buildAccessMenu ile, sayfa
// koruması canAccessPage ile, düğmeler can ile bundan çizilir. Bu yalnızca arayüzdür; asıl kontrol her remote
// fonksiyondaki requirePermission'dır.
export const getMyAccess = query(async () => {
	requireUser(); // 🔒
	return await getAcl();
});
