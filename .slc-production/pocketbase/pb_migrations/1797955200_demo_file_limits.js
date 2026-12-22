/// <reference path="../pb_data/types.d.ts" />
/**
 * demo_crud dosya alanları: PNG, JPEG, WebP, PDF; dosya başına en fazla 1 MB (önceden tür sınırı yoktu, boyut PocketBase'in
 * varsayılanı olan 5 MB'tı). Formdaki sınırlarla aynı (src/lib/app/demo-data.ts → DEMO_FILE). Kayıtlı dosyalara dokunmaz;
 * PocketBase yalnızca yeni yüklenen dosyayı denetler.
 */
const FIELDS = ['file_optional_multiple', 'file_optional_single'];

const apply = (app, { maxSize, mimeTypes }) => {
	const collection = app.findCollectionByNameOrId('demo_crud');
	for (const name of FIELDS) {
		const field = collection.fields.getByName(name);
		field.maxSize = maxSize;
		field.mimeTypes = mimeTypes;
	}
	app.save(collection);
};

migrate(
	(app) => apply(app, { maxSize: 1048576, mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'] }),
	(app) => apply(app, { maxSize: 0, mimeTypes: [] })
);
