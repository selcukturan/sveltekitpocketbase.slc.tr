import { command } from '$app/server';
import { Collections } from '#lib/types/pocketbase-types.js';
import { requirePermission } from '#lib/server/acl.js';
import { throwError } from '#lib/server/error.js';
import { pb, read, sendInBatches } from '#lib/server/pb-helpers.js';
import { randomDemoRecord } from '#lib/app/demo-data.js';

// Demo verisi: Veri Tablosu sayfalarını büyük bir listeyle denemek için demo_crud'a rastgele kayıt ekler.
// Yalnızca 'demo.seed' özelliğine izni olanlar (Herkes'e açık değil; developer/system rolleri her şeye izinli).
// .remote.ts yalnızca remote fonksiyon dışa aktarabilir: düğme aynı anahtarı kendisi yazar (data-table/SeedButton.svelte).
const SEED_RESOURCE = 'demo.seed';
const SEED_COUNT = 10_000;

/** demo_crud'a SEED_COUNT rastgele kayıt ekler (Batch API, 50'lik parçalar). Liste tazelemesini istemci yapar. */
export const seedDemoRecords = command(async () => {
	await requirePermission(SEED_RESOURCE); // 🔒

	const client = pb();
	const [single, multiple] = await Promise.all([
		read(client.collection(Collections.DemoRelationInputSingle).getFullList({ fields: 'id' })),
		read(client.collection(Collections.DemoRelationInputMultiple).getFullList({ fields: 'id' }))
	]);
	const singleIds = single.map((r) => r.id);
	const multipleIds = multiple.map((r) => r.id);

	const records = Array.from({ length: SEED_COUNT }, (_, i) => randomDemoRecord(i + 1, singleIds, multipleIds));
	const failure = await sendInBatches(client, records, (batch, record) => batch.collection(Collections.DemoCrud).create(record));
	if (failure) throwError(failure);
	return { created: SEED_COUNT };
});
