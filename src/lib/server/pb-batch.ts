import type { BatchService } from 'pocketbase';
import { ResultAsync } from 'neverthrow';
import { mapUnknownToError } from '#lib/server/error.js';

// PocketBase ayarlarındaki Batch API "max requests" değeriyle aynı olmalı (varsayılan 50).
export const BATCH_SIZE = 50;

/**
 * Kayıt işlemlerini PocketBase Batch API ile BATCH_SIZE'lık parçalar hâlinde gönderir. Her parça atomiktir (tek
 * transaction; koleksiyon kuralları ve hook'lar satır satır uygulanır), parçalar arası değildir. İlk hatada durur ve
 * hatayı döner; başarılıysa undefined. Çağıran önce listeyi tazeler (önceki parçalar kaydedilmiş olabilir), sonra
 * `throwError` ile fırlatır.
 * @example const failure = await sendInBatches(pb, ids, (batch, id) => batch.collection('demo').delete(id));
 */
export async function sendInBatches<T>(pb: { createBatch(): BatchService }, items: readonly T[], add: (batch: BatchService, item: T) => void): Promise<unknown> {
	for (let i = 0; i < items.length; i += BATCH_SIZE) {
		const batch = pb.createBatch();
		for (const item of items.slice(i, i + BATCH_SIZE)) add(batch, item);
		const sent = await ResultAsync.fromPromise(batch.send(), mapUnknownToError);
		if (sent.isErr()) return sent.error;
	}
	return undefined;
}
