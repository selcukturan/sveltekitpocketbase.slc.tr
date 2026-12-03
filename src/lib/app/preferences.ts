// Kullanıcının dil ve tema tercihi: çerezde (sunucu da okur). Sunucu ilk HTML'i tercih edilen dilde ve temada çizer
// (hooks.server.ts); tercih yoksa uygulama ayarlarındaki varsayılan geçerlidir. Tercih yalnızca kullanıcı seçince yazılır.
// httpOnly değil: tarayıcı yazar. Gizli bilgi taşımaz.

export const LANG_COOKIE = 'slc_lang';
export const THEME_COOKIE = 'slc_theme';

export const LANGS = ['tr', 'en'] as const;
export const THEMES = ['light', 'dark', 'system'] as const;
export type Lang = (typeof LANGS)[number];
export type Theme = (typeof THEMES)[number];

/** Çerez değeri geçerliyse kendisi, değilse undefined (bozuk ya da eski değer yok sayılır). */
export function pick<T extends string>(value: string | undefined | null, allowed: readonly T[]): T | undefined {
	return allowed.includes(value as T) ? (value as T) : undefined;
}

/** Tarayıcıda tercihi çereze yazar (1 yıl). */
export function savePreference(name: typeof LANG_COOKIE | typeof THEME_COOKIE, value: string) {
	const secure = location.protocol === 'https:' ? '; Secure' : '';
	document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}
