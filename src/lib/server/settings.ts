import { Collections, type SysSettingsResponse, type TypedPocketBase } from '#lib/types/pocketbase-types.js';
import type { PublicSettings } from '#lib/app/settings.js';

// Uygulama ayarları (sys_settings): tek kayıt, sabit id (migration 1757107393_initial_settings). Herkese açık okunur (viewRule boş);
// bu yüzden her istekte değil, bellekte tutulur. Güncellenince (page.remote.ts → updateSettings) önbellek boşaltılır.
// Tek sunucu süreci varsayılır; birden çok süreçte kısa süre (TTL) eski değer görülebilir.
export const SETTINGS_ID = 'appsettings0001';
const TTL = 60_000;

let cache: { value: PublicSettings; at: number } | undefined;

const DEFAULTS: PublicSettings = {
	application_name: '',
	logo: '',
	default_language: 'en',
	default_theme: 'system',
	maintenance_mode: false,
	maintenance_message: '',
	updated: ''
};

function toPublic(record: SysSettingsResponse): PublicSettings {
	return {
		application_name: record.application_name ?? '',
		logo: record.logo ?? '',
		default_language: record.default_language || 'en',
		default_theme: record.default_theme || 'system',
		maintenance_mode: Boolean(record.maintenance_mode),
		maintenance_message: record.maintenance_message ?? '',
		updated: record.updated
	};
}

/** Ayarlar (önbellekten). Kayıt okunamazsa varsayılanlar: uygulama ayarsız da açılır. */
export async function getAppSettings(pb: TypedPocketBase): Promise<PublicSettings> {
	if (cache && Date.now() - cache.at < TTL) return cache.value;
	try {
		const record = await pb.collection(Collections.SysSettings).getOne(SETTINGS_ID);
		cache = { value: toPublic(record), at: Date.now() };
		return cache.value;
	} catch (error) {
		console.error('[settings] okunamadı, varsayılanlar kullanılıyor:', error);
		return DEFAULTS;
	}
}

/** Güncellemeden sonra: bir sonraki okuma veritabanından */
export function invalidateAppSettings() {
	cache = undefined;
}

/** Logo dosyası (PocketBase'den; /app-logo rotası tarayıcıya verir) */
export async function fetchLogo(pb: TypedPocketBase): Promise<Response | undefined> {
	const settings = await getAppSettings(pb);
	if (!settings.logo) return undefined;
	const record = await pb.collection(Collections.SysSettings).getOne(SETTINGS_ID, { fields: 'id,collectionId,collectionName,logo' });
	return fetch(pb.files.getURL(record, settings.logo));
}
