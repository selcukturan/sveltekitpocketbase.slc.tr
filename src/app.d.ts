import type { TypedPocketBase } from '#lib/types/pocketbase-types.js';
import type { AuthRecord } from 'pocketbase';
import { CustomAuthStore } from '#lib/server/pb.js';

declare global {
	// Geçerli dil ve tema: çerezdeki tercih, yoksa uygulama ayarlarındaki varsayılan (app.html'e hooks.server.ts yazar)
	interface Window {
		__slc?: { lang: string; theme: string };
	}
	namespace App {
		interface Error {
			type: 'pb' | 'general';
			errorId: string;
			message: string;
		}
		interface Locals {
			pb: TypedPocketBase;
			auth: CustomAuthStore;
			user: AuthRecord;
			// Geçerli dil (çerez ya da uygulama ayarı; hooks.server.ts)
			lang: 'tr' | 'en';
		}
		interface PageState {
			message?: string;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
