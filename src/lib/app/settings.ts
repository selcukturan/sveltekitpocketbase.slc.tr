import { page } from '$app/state';
import { t } from '#lib/app/localization/index.js';

// Uygulama ayarları istemcide: kök layout'un sunucu load'u verir (src/routes/+layout.server.ts → page.data.settings).
// Kaynak: sys_settings (src/lib/server/settings.ts). Kaydedince invalidateAll() ile tazelenir.
export type PublicSettings = {
	application_name: string;
	logo: string; // dosya adı; adres için appLogo()
	default_language: 'tr' | 'en';
	default_theme: 'system' | 'light' | 'dark';
	maintenance_mode: boolean;
	maintenance_message: string;
	updated: string; // logo önbelleğini kırmak için
};

export const DEFAULT_LOGO = '/images/logo/logo_512.png';

export const appSettings = (): PublicSettings | undefined => page.data.settings as PublicSettings | undefined;

/** Uygulama adı: ayarlarda boşsa çeviri dosyasındaki ad (dile göre) */
export const appName = () => appSettings()?.application_name || t('app_name');

/** Logo adresi: ayarlarda logo yoksa varsayılan görsel */
export const appLogo = () => {
	const settings = appSettings();
	return settings?.logo ? `/app-logo?v=${encodeURIComponent(settings.updated)}` : DEFAULT_LOGO;
};
