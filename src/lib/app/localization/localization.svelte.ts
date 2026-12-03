import { page } from '$app/state';
import { tr, en, type BaseTranslationKeys } from './translations';

// ------------------------------ BEGIN Translations Object ---------------------------------------
const translations = { tr, en } as const;
// ------------------------------ END Translations Object ---------------------------------------

// ------------------------------ BEGIN Types -----------------------------------------------------
type SupportedLangs = keyof typeof translations;
type Language = { readonly code: SupportedLangs; readonly name: string };
// ------------------------------ END Types -------------------------------------------------------

// ------------------------------ BEGIN Readonly Supported Languages ------------------------------
const supported: Language[] = [
	{ code: 'tr', name: 'Türkçe' },
	{ code: 'en', name: 'English' }
];
supported.forEach(Object.freeze);
Object.freeze(supported);
export const supportedLanguages: readonly Language[] = supported;
// ------------------------------ END Readonly Supported Languages --------------------------------

// ------------------------------ BEGIN Get Initial Language Method -------------------------------
const STORAGE_KEY = 'slc:lang';

// localStorage gizli pencerede ya da engelliyken hata verebilir: tercih yalnızca bu oturumda kalır
function readStoredLang(): string | null {
	try {
		return localStorage.getItem(STORAGE_KEY);
	} catch {
		return null;
	}
}

function getInitialLang(): SupportedLangs {
	if (typeof window !== 'undefined') {
		// Önce kullanıcının tarayıcıdaki tercihi, yoksa uygulama ayarlarındaki varsayılan dil (app.html: window.__slc)
		for (const lang of [readStoredLang(), window.__slc?.lang]) {
			if (lang && supportedLanguages.some((s) => s.code === lang)) return lang as SupportedLangs;
		}
	}

	return 'en';
}

// <html lang> seçili dili gösterir (ekran okuyucu telaffuzu, yazım denetimi, tarayıcı çevirisi). Sunucu varsayılan
// dili yazar (app.html: %slc.lang%); tarayıcıdaki tercih farklıysa burada düzeltilir.
function applyDocumentLang(lang: SupportedLangs) {
	if (typeof document !== 'undefined') document.documentElement.lang = lang;
}
// ------------------------------ END Get Initial Language Method --------------------------------

// ------------------------------ BEGIN Selected State and Language Management -------------------
const initialLang = getInitialLang();
let selected = $state<SupportedLangs>(initialLang);
applyDocumentLang(initialLang);
// Sunucuda (SSR: tanıtım ve giriş) modül durumu kullanılmaz (istekler arasında paylaşılırdı): dil isteğin kendi
// verisinden, uygulama ayarlarındaki varsayılan dilden okunur (page.data.settings; kök +layout.server.ts). Tarayıcı da
// tercih yoksa aynı dilden başlar (window.__slc), böylece hidrasyonda metin değişmez. Çizim dışında okunamazsa 'en'.
function serverLang(): SupportedLangs {
	try {
		const lang = (page.data?.settings as { default_language?: string } | undefined)?.default_language;
		if (lang && supportedLanguages.some((s) => s.code === lang)) return lang as SupportedLangs;
	} catch {
		// page yalnızca çizim sırasında okunabilir
	}
	return 'en';
}

export function getSelectedLang(): SupportedLangs {
	return typeof window === 'undefined' ? serverLang() : selected;
}
export function setSelectedLang(lang: SupportedLangs) {
	if (supportedLanguages.some((s) => s.code === lang)) {
		selected = lang;
		applyDocumentLang(lang);
		try {
			localStorage.setItem(STORAGE_KEY, lang);
		} catch {
			// kaydedilemezse dil yalnızca bu oturumda geçerli
		}
	}
}
// ------------------------------ END Selected State and Language Management ---------------------

// ------------------------------ BEGIN Get Translation ------------------------------------------
// Çeviri tanımı:
// welcome_message: 'Merhaba {name}, {count} yeni mesajın var'

// Kullanım:
// t('welcome_message', { name: 'Selçuk', count: 5 })
// → "Merhaba Selçuk, 5 yeni mesajın var"

// fallback: anahtar bulunamazsa döndürülecek metin (örn: çeviri anahtarı olmayan hata mesajları)
// t('Bu alan gereklidir.', undefined, 'Bu alan gereklidir.') → "Bu alan gereklidir."

export type TranslationParams = Record<string, string | number>;

export function t(key: BaseTranslationKeys | (string & {}), params?: TranslationParams, fallback?: string): string {
	const lang = getSelectedLang();
	const text = translations[lang][key as BaseTranslationKeys] ?? fallback ?? `"${key}" not found in "${lang}"`;

	if (!params) return text;
	return text.replace(/\{(\w+)\}/g, (_: string, k: string) => (k in params ? String(params[k]) : `{${k}}`));
}

// ------------------------------ END Get Translation --------------------------------------------
