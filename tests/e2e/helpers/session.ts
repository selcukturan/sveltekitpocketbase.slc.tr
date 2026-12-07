import type { BrowserContext } from '@playwright/test';

// Dil ve tema tercihi çerezde (src/lib/app/preferences.ts). Testler Türkçe arayüz metinleriyle yazıldığı için test
// tarayıcıları slc_lang=tr ile başlar (uygulamanın varsayılan dili 'en'). Sunucu da tercihi okuduğu için SSR çıktısı
// tercih edilen dilde gelir; JS'siz ve tercihsiz tarayıcı varsayılan dili görür.
// Port playwright.config.ts'te .env.development'tan process.env'e yazılır.
export const ORIGIN = `http://localhost:${process.env.PORT ?? '5173'}`;

export const prefCookie = (name: 'slc_lang' | 'slc_theme', value: string) => ({
	name,
	value,
	domain: 'localhost',
	path: '/',
	expires: -1,
	httpOnly: false,
	secure: false,
	sameSite: 'Lax' as const
});

/** Oturumsuz tarayıcı durumu (dil tercihi tr). */
export const NO_SESSION = { cookies: [prefCookie('slc_lang', 'tr')], origins: [] };

/** Bağlama dil ya da tema tercihi verir (sayfa açılmadan önce). */
export const setPreference = (context: BrowserContext, name: 'slc_lang' | 'slc_theme', value: string) => context.addCookies([prefCookie(name, value)]);
