/**
 * snapshot migration
 *
 * ```bash
 * ./pb/pocketbase migrate collections
 * ```
 * - "Containers - Attach Shell"den yukarıdaki komut çalıştırılır.
 *      Kod mevcut koleksiyonları ve yapılarını bir "snapshot" olarak kaydeder.
 *      Oluşan dosya içeriği `1757071360_initial_snapshot.js` dosyasına aktarılır.
 * - `_initial_` orta ekine sahip dosyalar kurulum dosyalarıdır ve sıraları önemlidir. Başlangıç verileri içerirler.
 * - Temiz bir ilk kurulum için `_initial_` dosyaları haricindeki tüm dosyalar silinir.
 * - `_initial_` dışındaki dosyalar, geliştirme ve değişiklikler için kullanılan migration dosyalarıdır.
 *
 *
 *
 * 1 - snapshot al
 * 2 - snapshot'ı 1757071360_initial_snapshot.js dosyasına taşı
 * 3 - diğer migration dosyalarını sil
 * 4 - docker container'ını ve imajı sil
 * 5 - pb_data klasörünü boşalt
 * 6 - npm run pb komutunu çalıştır
 *
 * Not: Temiz kurulum için serverda "Persistent storage"ten `pb_data` klasörünü sil.
 *
 * Snapshot yalnızca şemayı (koleksiyonlar, alanlar, kurallar) alır. Silinen migration'ların veri ve ayar etkileri
 * `_initial_` dosyalarına işlenmelidir:
 * - PocketBase ayarları (ör. Batch API açık) pb_data'da durur, snapshot'a girmez: 1757107393_initial_settings.js
 * - Menü, işlemler ve izinler (acl_*): 1757107394_initial_acl.js
 * - Kontrol: temiz kurulumun ayarlarını (/api/settings) ve başlangıç kayıtlarını (rollerin level değerleri dahil)
 *   eski veritabanıyla karşılaştır; `npm run test:e2e` temiz veritabanında geçmeli (test verisini auth.setup ekler).
 * - Yalnızca yayımlanmış migration'ları topla ve CHANGELOG'a yaz: `_initial_` dosyaları var olan veritabanında yeniden
 *   çalışmaz; daha eski sürümden gelen kurulum önce o migration'ları içeren son sürümü çalıştırmalı.
 *
 */
migrate(
	() => {
		// migrate up
		console.log(`initial snapshot created.`);
	},
	() => {
		// migrate down
		console.log(`initial snapshot deleted.`);
	}
);
