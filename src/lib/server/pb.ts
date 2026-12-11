import type { TypedPocketBase } from '#lib/types/pocketbase-types.js';
import { type RequestEvent } from '@sveltejs/kit';
import { PB_BACKEND_URL, SESSION_COOKIE } from '$app/env/private';
import PocketBase, { BaseAuthStore, type SerializeOptions } from 'pocketbase';

// Oturum yalnızca bellekte, istek başına tutulur (her istekte çerezden yüklenir). LocalAuthStore sunucuda kullanılmaz:
// global localStorage olan ortamlarda (Node'un --localstorage-file seçeneği) oturum istekler arasında paylaşılırdı.
// Çerez adı SESSION_COOKIE (varsayılan 'slc_sess'; src/env.ts).
export class CustomAuthStore extends BaseAuthStore {
	loadFromCookie(cookieHeader: string, key?: string): void {
		super.loadFromCookie(cookieHeader, key || SESSION_COOKIE);
	}
	exportToCookie(options?: SerializeOptions, key?: string): string {
		return super.exportToCookie(options, key || SESSION_COOKIE);
	}
}

// IP okunamadı uyarısı sunucu açık kaldığı sürece bir kez yazılır (her istekte log dolmasın)
let addressWarned = false;

// Fabrika Fonksiyonu (Tüm kurulumu yöneten yer). withSession: false → çerez okunmaz, istemci anonimdir ((public) uçları).
export function createPocketBaseInstance(event: RequestEvent, withSession = true): { pb: TypedPocketBase; auth: CustomAuthStore } {
	const auth = new CustomAuthStore();

	if (withSession) auth.loadFromCookie(event.request.headers.get('cookie') || '');

	const pb = new PocketBase(PB_BACKEND_URL, auth, 'tr-TR') as TypedPocketBase;

	// Ziyaretçinin IP'si PocketBase'e tek değer olarak iletilir (istek sınırı IP başına tutulur). IP'yi adapter-node
	// çözer: ADDRESS_HEADER (ör. CF-Connecting-IP) ya da X-Forwarded-For + XFF_DEPTH; ayar yoksa soket adresi.
	// İstemcinin yazdığı başlıklar burada okunmaz. Başlık beklenip gelmediyse adapter hata fırlatır; IP gönderilmez ve
	// sunucu loguna bir kez uyarı yazılır (ör. Cloudflare'siz kurulumda ADDRESS_HEADER=CF-Connecting-IP kalmışsa: istek
	// sınırında bütün kullanıcılar tek IP sayılır; bkz. docs d05 Rate limiting).
	const userIp = (() => {
		try {
			return event.getClientAddress() || null;
		} catch (err) {
			if (!addressWarned) {
				addressWarned = true;
				console.warn(`[pb] Ziyaretçi IP'si okunamadı, PocketBase'e IP gönderilmiyor (ADDRESS_HEADER ayarını denetleyin): ${err instanceof Error ? err.message : err}`);
			}
			return null;
		}
	})();
	// Tarayıcının kimliği de iletilir (PocketBase logları)
	const userAgent = event.request.headers.get('user-agent');

	pb.beforeSend = (url, options) => {
		const newHeaders = { ...options.headers };

		if (userIp) newHeaders['cf-connecting-ip'] = userIp;
		if (userAgent) newHeaders['user-agent'] = userAgent;

		return { url, options: { ...options, headers: newHeaders } };
	};

	return { pb, auth };
}
