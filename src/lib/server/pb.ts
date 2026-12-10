import type { TypedPocketBase } from '#lib/types/pocketbase-types.js';
import { type RequestEvent } from '@sveltejs/kit';
import { PB_BACKEND_URL } from '$app/env/private';
import PocketBase, { BaseAuthStore, type SerializeOptions } from 'pocketbase';

// Oturum yalnızca bellekte, istek başına tutulur (her istekte çerezden yüklenir). LocalAuthStore sunucuda kullanılmaz:
// global localStorage olan ortamlarda (Node'un --localstorage-file seçeneği) oturum istekler arasında paylaşılırdı.
// Çerez adı 'sess'.
export class CustomAuthStore extends BaseAuthStore {
	loadFromCookie(cookieHeader: string, key?: string): void {
		super.loadFromCookie(cookieHeader, key || 'sess');
	}
	exportToCookie(options?: SerializeOptions, key?: string): string {
		return super.exportToCookie(options, key || 'sess');
	}
}

// Fabrika Fonksiyonu (Tüm kurulumu yöneten yer)
export function createPocketBaseInstance(event: RequestEvent): { pb: TypedPocketBase; auth: CustomAuthStore } {
	const auth = new CustomAuthStore();

	auth.loadFromCookie(event.request.headers.get('cookie') || '');

	const pb = new PocketBase(PB_BACKEND_URL, auth, 'tr-TR') as TypedPocketBase;

	// Ziyaretçinin IP'si PocketBase'e tek değer olarak iletilir (istek sınırı IP başına tutulur). IP'yi adapter-node
	// çözer: ADDRESS_HEADER (ör. CF-Connecting-IP) ya da X-Forwarded-For + XFF_DEPTH; ayar yoksa soket adresi.
	// İstemcinin yazdığı başlıklar burada okunmaz. Başlık beklenip gelmediyse adapter hata fırlatır; IP gönderilmez.
	const userIp = (() => {
		try {
			return event.getClientAddress() || null;
		} catch {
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
