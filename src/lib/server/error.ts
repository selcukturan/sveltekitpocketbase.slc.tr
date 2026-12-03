import { error, invalid } from '@sveltejs/kit';
import { ClientResponseError } from 'pocketbase';

// Kullanıcıya gösterilen hata mesajları çeviri anahtarıdır ('error_*'); istemcide `t(mesaj, undefined, mesaj)` ile çevrilir.
// PocketBase'in kendi mesajları anahtar olmadığından olduğu gibi gösterilir.

// PocketBase doğrulama kodu → çeviri anahtarı (istemcide `t()` ile çevrilir, parametreler alan metadata'sından dolar).
// Listede olmayan kodlar için PocketBase'in kendi mesajı gösterilir.
const pbCodeToMessageKey: Record<string, string> = {
	validation_required: 'err_required',
	validation_not_unique: 'err_not_unique',
	validation_min_text_constraint: 'err_min_length',
	validation_max_text_constraint: 'err_max_length'
};

/**
 * Remote form handler'larında kullanılır.
 * PocketBase 400 doğrulama hatalarını `invalid()` ile ilgili form alanının altına yönlendirir;
 * diğer hatalar için `throwError` davranışı geçerlidir.
 * @param err Yakalanan hata.
 * @param data Formun doğrulanmış verisi; hangi PocketBase alanının formda karşılığı olduğunu belirlemek için kullanılır.
 *             Formda karşılığı olmayan alan hataları form geneline (alan adıyla) yazılır.
 */
export function throwFormError(err: unknown, data: Record<string, unknown>): never {
	if (err instanceof ClientResponseError && err.status === 400) {
		const fieldErrors = (err.response?.data ?? {}) as Record<string, { code?: string; message?: string }>;

		const issues = Object.entries(fieldErrors).map(([pbField, fieldError]) => {
			// Dosya alanları 'alan+', '+alan', 'alan-' olarak gönderilir; hata ana alana yazılır.
			const key = pbField.replace(/^\+|[+-]$/g, '');
			const message = (fieldError.code && pbCodeToMessageKey[fieldError.code]) || fieldError.message || err.message;
			return Object.hasOwn(data, key) ? { message, path: [key] } : { message: `${key}: ${message}` };
		});

		invalid(...(issues.length > 0 ? issues : [err.response?.message || err.message]));
	}

	throwError(err);
}

/**
 * Hata yönetimi için merkezi bir servis.
 * PocketBase ve genel hataları ayrıştırır ve SvelteKit'in `error` fonksiyonu ile
 * uygun HTTP hata yanıtını fırlatır.
 * Bu, SvelteKit'in en üst seviye hata yakalama mekanizmasını tetikler (+error.svelte).
 * @param err Yakalanan hata (PocketBase veya genel).
 * @throws {HttpError} SvelteKit'in HTTP hata yanıtı oluşturması için bir hata fırlatır.
 */
export function throwError(err: unknown): never {
	if (err instanceof ClientResponseError) {
		// Batch API hatası ("Batch transaction failed."): asıl sebep başarısız alt isteğin yanıtında
		// (data.requests[n].response). Durumu ondan alınır, mesaj çeviri anahtarı olur (PocketBase'inki İngilizce).
		const failed = Object.values((err.data?.data?.requests ?? {}) as Record<string, { response?: { status?: number; message?: string } }>)[0]?.response;
		if (failed) {
			console.error('PocketBase Batch Hatası:', failed.status, failed.message);
			const status = failed.status && failed.status >= 400 && failed.status <= 599 ? failed.status : 400;
			throw error(status, 'error_batch_failed', { type: 'pb', errorId: '' });
		}

		const statusCode = err.status >= 400 && err.status <= 599 ? err.status : 500;
		const message = err.data.message || err.message || 'error_db_operation';

		console.error('PocketBase Hatası:', message);

		// SvelteKit'in error fonksiyonunu çağırarak hata fırlat.
		// Bu, işlemi durdurur ve en yakın +error.svelte dosyasını render eder.
		throw error(statusCode, message, {
			type: 'pb',
			errorId: ''
		});
	}

	if (err instanceof Error) {
		console.error('Genel Hata:', err);
		// İç hata mesajı istemciye gitmez (sunucu ayrıntısı sızabilir); yalnızca bilerek verilen çeviri anahtarı geçer
		// (ör. mapUnknownToError → 'error_unexpected').
		const message = /^error_\w+$/.test(err.message) ? err.message : 'error_unexpected';
		throw error(500, message, {
			type: 'general',
			errorId: ''
		});
	}

	console.error('Beklenmedik Hata:', 'Beklenmedik bir hata oluştu.');
	// Yakalanamayan diğer tüm durumlar için
	throw error(500, 'error_unexpected', {
		type: 'general',
		errorId: ''
	});
}

/**
 * 'unknown' tipindeki bir hatayı, uygulamamızda bilinen ve yönetilebilir
 * bir hata tipine (`ClientResponseError | Error`) dönüştürür.
 * Bu fonksiyon, ResultAsync.fromPromise için standart bir errorHandler olarak kullanılır.
 * @param error Yakalanan bilinmeyen hata.
 * @returns Tipikleştirilmiş bir ClientResponseError veya standart Error nesnesi.
 */
export function mapUnknownToError(error: unknown): ClientResponseError | Error {
	if (error instanceof ClientResponseError) {
		return error;
	}
	if (error instanceof Error) {
		return error;
	}
	// Diğer tüm durumlar (örneğin bir string fırlatılması) için yeni bir Error oluştur.
	console.error('Beklenmedik hata nesnesi:', error);
	return new Error('error_unexpected');
}
