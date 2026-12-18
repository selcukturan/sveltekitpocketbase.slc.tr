# Belgeler Fihristi (Türkçe)

English version: [`../en/README.md`](../en/README.md) · Başlık eşleme tablosu: [`../ANCHORS.md`](../ANCHORS.md)

---

## [`d00_core.md`](./d00_core.md) — Çekirdek Konsept (Core Concept)

Üç dosyalı CRUD sayfa yapısını (`page.shared.ts`, `page.remote.ts`, `+page.svelte`), Valibot input builder'larını, form sarmalayıcılarını (`form_inputs`) ve üç katmanlı doğrulama ile hata mesajı akışını anlatır. Yeni CRUD sayfası ve yeni input tipi ekleme adımlarını da içerir.

- [Temel ilkeler](./d00_core.md#temel-ilkeler)
- [Gezinme kuralı ve route grupları](./d00_core.md#gezinme-kuralı-ve-route-grupları)
- [Genel akış](./d00_core.md#genel-akış)
- [page.shared.ts: şemalar](./d00_core.md#pagesharedts-şemalar)
- [Input builder'ları](./d00_core.md#input-builderları)
  - [Metadata (`InputMeta`)](./d00_core.md#metadata-inputmeta)
  - [Builder yazım kalıbı](./d00_core.md#builder-yazım-kalıbı)
- [Dosya alanı ve gölge alanlar](./d00_core.md#dosya-alanı-ve-gölge-alanlar)
- [page.remote.ts: sunucu](./d00_core.md#pageremotets-sunucu)
  - [Yardımcılar](./d00_core.md#yardımcılar)
  - [Ne zaman `form`, ne zaman `command`?](./d00_core.md#ne-zaman-form-ne-zaman-command)
- [+page.svelte: sayfa](./d00_core.md#pagesvelte-sayfa)
  - [Form ve form örneği](./d00_core.md#form-ve-form-örneği)
  - [`form.for(key)` neden gerekli?](./d00_core.md#formforkey-neden-gerekli)
  - [Ortak input listesi](./d00_core.md#ortak-input-listesi)
  - [Gönderim akışı (`createFormSave`)](./d00_core.md#gönderim-akışı-createformsave)
- [Form sarmalayıcıları (form_inputs)](./d00_core.md#form-sarmalayıcıları-form_inputs)
  - [`useFormField`](./d00_core.md#useformfield)
  - [Başlangıç değeri kullanıcı değişikliği değildir](./d00_core.md#başlangıç-değeri-kullanıcı-değişikliği-değildir)
  - [Kaydın yeniden gelmesi (`record`)](./d00_core.md#kaydın-yeniden-gelmesi-record)
  - [Öncelik: prop > metadata](./d00_core.md#öncelik-prop--metadata)
  - [`onValueChange` ayrı alınır](./d00_core.md#onvaluechange-ayrı-alınır)
  - [`multiple` olan sarmalayıcılar (Select, Relation, File)](./d00_core.md#multiple-olan-sarmalayıcılar-select-relation-file)
- [Doğrulama katmanları ve hata mesajları](./d00_core.md#doğrulama-katmanları-ve-hata-mesajları)
  - [Çeviri anahtarları](./d00_core.md#çeviri-anahtarları)
- [Yeni bir CRUD sayfası eklemek](./d00_core.md#yeni-bir-crud-sayfası-eklemek)
- [Yeni bir input tipi eklemek](./d00_core.md#yeni-bir-input-tipi-eklemek)
- [Kurallar ve tuzaklar](./d00_core.md#kurallar-ve-tuzaklar)
- [Dosya haritası](./d00_core.md#dosya-haritası)

---

## [`d01_datatable.md`](./d01_datatable.md) — DataTable

Sanal kaydırmalı (satır geri dönüşümlü) veri tablosu bileşenini anlatır: `createList` (`ListState`), `defineTable`, `defineFilters` / `FilterBar`, kolonlar, props, olaylar, klavye/fare gezinmesi, seçim, kopyala/yapıştır, hücre düzenleme, satır silme, çoklu sıralama, footer hesapları, snippet'ler ve tema değişkenleri.

- [Hızlı başlangıç](./d01_datatable.md#hızlı-başlangıç)
- [Mimari](./d01_datatable.md#mimari)
- [ListState (`createList`)](./d01_datatable.md#liststate-createlist)
- [Tablo tanımı (`defineTable`)](./d01_datatable.md#tablo-tanımı-definetable)
  - [Sayfada kolonlar: `columnsFor<Item>()`](./d01_datatable.md#sayfada-kolonlar-columnsforitem)
- [Filtreler (`defineFilters`, `FilterBar`)](./d01_datatable.md#filtreler-definefilters-filterbar)
- [Kolonlar](./d01_datatable.md#kolonlar)
- [Props](./d01_datatable.md#props)
- [Olaylar](./d01_datatable.md#olaylar)
- [Klavye ve fare](./d01_datatable.md#klavye-ve-fare)
  - [Gezinme](./d01_datatable.md#gezinme)
  - [Seçim ve pano](./d01_datatable.md#seçim-ve-pano)
  - [Düzenleme](./d01_datatable.md#düzenleme)
  - [Başlık](./d01_datatable.md#başlık)
- [Satır seçimi](./d01_datatable.md#satır-seçimi)
- [Hücre aralığı ve çoklu seçim](./d01_datatable.md#hücre-aralığı-ve-çoklu-seçim)
- [Kopyalama ve yapıştırma](./d01_datatable.md#kopyalama-ve-yapıştırma)
- [Excel'e aktarma (XLSX)](./d01_datatable.md#excele-aktarma-xlsx)
- [Hücre düzenleme](./d01_datatable.md#hücre-düzenleme)
  - [Tablo tarafı](./d01_datatable.md#tablo-tarafı)
  - [Sayfa tarafı (önerilen kalıp)](./d01_datatable.md#sayfa-tarafı-önerilen-kalıp)
- [Satır silme (`createRowDelete`)](./d01_datatable.md#satır-silme-createrowdelete)
- [Sıralama](./d01_datatable.md#sıralama)
- [Footer](./d01_datatable.md#footer)
- [Görünüm ve kullanıcı ayarları](./d01_datatable.md#görünüm-ve-kullanıcı-ayarları)
- [Render'ın tam kontrolü (snippet'ler)](./d01_datatable.md#renderın-tam-kontrolü-snippetler)
  - [Yapı](./d01_datatable.md#yapı)
  - [Tam örnek](./d01_datatable.md#tam-örnek)
  - [Hücre bazında düzenlenebilirlik (`editable`)](./d01_datatable.md#hücre-bazında-düzenlenebilirlik-editable)
  - [İpuçları](./d01_datatable.md#ipuçları)
  - [Diğer snippet'ler](./d01_datatable.md#diğer-snippetler)
- [Dışarıdan erişim (`bind:this`)](./d01_datatable.md#dışarıdan-erişim-bindthis)
- [Tema (CSS değişkenleri)](./d01_datatable.md#tema-css-değişkenleri)
- [Kritik bilgiler](./d01_datatable.md#kritik-bilgiler)
- [Tarifler ve ipuçları](./d01_datatable.md#tarifler-ve-ipuçları)
- [Test](./d01_datatable.md#test)
- [Demolar](./d01_datatable.md#demolar)
- [Sınırlar ve bilinçli tercihler](./d01_datatable.md#sınırlar-ve-bilinçli-tercihler)

---

## [`d02_layout.md`](./d02_layout.md) — Uygulama Yerleşimi, Menü ve Yetki

Tek iskeletli uygulama yerleşimini, ekran boyutlarını, veritabanı tabanlı menü ağacını (`NavTree`), konum çubuğunu, Ctrl+K menü aramasını, erişilebilirlik kurallarını, üç katmanlı renk sistemini, uygulama ayarlarını (`sys_settings`, bakım modu) ve ACL yetki sistemini anlatır.

- [Yerleşim](./d02_layout.md#yerleşim)
  - [Ekran boyutları](./d02_layout.md#ekran-boyutları)
- [Menü verisi](./d02_layout.md#menü-verisi)
- [Aktif yol](./d02_layout.md#aktif-yol)
- [Konum çubuğu (breadcrumb)](./d02_layout.md#konum-çubuğu-breadcrumb)
- [Menüde arama (Ctrl+K)](./d02_layout.md#menüde-arama-ctrlk)
- [Menü ağacı (`NavTree`)](./d02_layout.md#menü-ağacı-navtree)
- [Gizleme ve daraltma](./d02_layout.md#gizleme-ve-daraltma)
- [Yeni sayfa ya da modül eklemek](./d02_layout.md#yeni-sayfa-ya-da-modül-eklemek)
- [Erişilebilirlik](./d02_layout.md#erişilebilirlik)
- [Renk sistemi](./d02_layout.md#renk-sistemi)
- [Uygulama ayarları](./d02_layout.md#uygulama-ayarları)
- [Yetki sistemi](./d02_layout.md#yetki-sistemi)
  - [Kullanıcılar ve roller](./d02_layout.md#kullanıcılar-ve-roller)
  - [Etkin izin](./d02_layout.md#etkin-izin)
  - [Çekirdek fonksiyonlar (`src/lib/app/acl/access.ts`)](./d02_layout.md#çekirdek-fonksiyonlar-srclibappaclaccessts)
  - [Başlangıç verisi](./d02_layout.md#başlangıç-verisi)
  - [Uygulanması (3c)](./d02_layout.md#uygulanması-3c)
  - [Yetki ekranı (3d)](./d02_layout.md#yetki-ekranı-3d)
  - [Kaynak ve işlem düzenleme (3e)](./d02_layout.md#kaynak-ve-işlem-düzenleme-3e)
  - [`label` ve `search_label` (Türkçe arama)](./d02_layout.md#label-ve-search_label-türkçe-arama)
  - [Testler](./d02_layout.md#testler)
- [Yol haritası](./d02_layout.md#yol-haritası)

---

## [`d03_toast_tooltip.md`](./d03_toast_tooltip.md) — Toast ve Tooltip

Bildirim (`toast`) ve ipucu (`tooltip`) bileşenlerinin API'sini, süre/kuyruk/birleştirme kurallarını, `popover="manual"` üst katman ve modal diyalog davranışını, CSS anchor positioning konumlandırmasını, `tooltipDelegate` kullanımını ve erişilebilirlik/test kalıplarını anlatır.

- [Toast](./d03_toast_tooltip.md#toast)
  - [Toaster'lar](./d03_toast_tooltip.md#toasterlar)
  - [API](./d03_toast_tooltip.md#api)
  - [Toast alanları](./d03_toast_tooltip.md#toast-alanları)
  - [Süreler](./d03_toast_tooltip.md#süreler)
  - [Görünür sınır, kuyruk ve birleştirme](./d03_toast_tooltip.md#görünür-sınır-kuyruk-ve-birleştirme)
  - [Erişilebilirlik](./d03_toast_tooltip.md#toast-erişilebilirlik)
  - [Üst katman ve diyaloglar](./d03_toast_tooltip.md#üst-katman-ve-diyaloglar)
  - [Tarifler](./d03_toast_tooltip.md#tarifler)
  - [Testlerde toast](./d03_toast_tooltip.md#testlerde-toast)
- [Tooltip](./d03_toast_tooltip.md#tooltip)
  - [Kullanım](./d03_toast_tooltip.md#kullanım)
  - [Çok sayıda öğe: `tooltipDelegate`](./d03_toast_tooltip.md#çok-sayıda-öğe-tooltipdelegate)
  - [Seçenekler](./d03_toast_tooltip.md#seçenekler)
  - [Davranış](./d03_toast_tooltip.md#davranış)
  - [Erişilebilirlik](./d03_toast_tooltip.md#tooltip-erişilebilirlik)
  - [Konum ve üst katman](./d03_toast_tooltip.md#konum-ve-üst-katman)
  - [Ne zaman kullanılmaz](./d03_toast_tooltip.md#ne-zaman-kullanılmaz)

---

## [`d04_getting_started.md`](./d04_getting_started.md) — Kurulum: Kendi Bilgisayarında Çalıştırma

Projeyi klonlayıp yerelde çalıştırma: gereksinimler, hızlı başlangıç (`npm install`, `npm run pb`, `npm run dev`), hazır demo hesapları ve uyarısı, ortam değişkenleri ve portlar, komutlar, migration'lar, testler, sorun giderme.

- [Gereksinimler](./d04_getting_started.md#gereksinimler)
- [Hızlı başlangıç](./d04_getting_started.md#hızlı-başlangıç)
- [Hazır hesaplar](./d04_getting_started.md#hazır-hesaplar)
- [Ortam değişkenleri ve portlar](./d04_getting_started.md#ortam-değişkenleri-ve-portlar)
- [Sık kullanılan komutlar](./d04_getting_started.md#sık-kullanılan-komutlar)
- [Veritabanı şeması ve migration'lar](./d04_getting_started.md#veritabanı-şeması-ve-migrationlar)
- [Testler](./d04_getting_started.md#testler)
- [Sorun giderme](./d04_getting_started.md#sorun-giderme)

---

## [`d05_deployment.md`](./d05_deployment.md) — Dağıtım: Sunucuya Kurulum

Sunucuda yayına alma: iki konteyner (uygulama ve PocketBase), hazır hesaplar için ilk iş adımları, ortam değişkenleri, Docker Compose ile kurulum, canlı demonun Coolify ve Cloudflare ile yayınlanma biçimi, PocketBase panelinin korunması, güvenlik başlıkları (CSP), güncelleme, yedekleme ve izleme, yayın öncesi kontrol listesi.

- [Genel bakış](./d05_deployment.md#genel-bakış)
- [Hazır hesaplar: ilk iş](./d05_deployment.md#hazır-hesaplar-ilk-iş)
- [Ortam değişkenleri](./d05_deployment.md#ortam-değişkenleri)
- [Docker Compose ile kurulum](./d05_deployment.md#docker-compose-ile-kurulum)
- [Biz böyle yapıyoruz: Coolify ve Cloudflare](./d05_deployment.md#biz-böyle-yapıyoruz-coolify-ve-cloudflare)
- [PocketBase yönetim paneli](./d05_deployment.md#pocketbase-yönetim-paneli)
- [Rate limiting: istek sınırı](./d05_deployment.md#rate-limiting-istek-sınırı)
- [Güvenlik başlıkları](./d05_deployment.md#güvenlik-başlıkları)
- [Güncelleme ve migration'lar](./d05_deployment.md#güncelleme-ve-migrationlar)
- [Yedekleme](./d05_deployment.md#yedekleme)
- [Yayın öncesi kontrol listesi](./d05_deployment.md#yayın-öncesi-kontrol-listesi)

---

## [`todo.md`](./todo.md) — Yapılacaklar

Ertelenen işleri, mimari kararları, yetki ve bildirimlerdeki açık soruları ve isteğe bağlı tasarım/test takip maddelerini listeler.

- [Kararlar](./todo.md#kararlar)
- [Yetki](./todo.md#yetki)
  - [Bildirimlerde "Tümünü kaldır": kalan sorular](./todo.md#bildirimlerde-tümünü-kaldır-kalan-sorular)
  - [İzin değişikliklerinin açık oturumlara yansıması (Aşama 4c)](./todo.md#izin-değişikliklerinin-açık-oturumlara-yansıması-aşama-4c)
  - [Diğer](./todo.md#diğer)
- [Form ve girdiler](./todo.md#form-ve-girdiler)
- [DataTable](./todo.md#datatable)
- [Tasarım](./todo.md#tasarım)

---

## Konuya göre

Sık aranan kavramlar ve tanımlayıcılar için hızlı arama tablosu:

| Kavram / Tanımlayıcı                                                    | Belge ve bölüm                                                                                                                                                                                                              |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page.shared.ts` / `page.remote.ts` / `+page.svelte`                    | [`d00_core.md` — Genel akış](./d00_core.md#genel-akış), [Yeni bir CRUD sayfası eklemek](./d00_core.md#yeni-bir-crud-sayfası-eklemek)                                                                                        |
| Input builder'ları (`Text`, `Number`, `Date`, `Datetime`, `File`…)      | [`d00_core.md` — Input builder'ları](./d00_core.md#input-builderları)                                                                                                                                                       |
| `InputMeta`, metadata                                                   | [`d00_core.md` — Metadata (`InputMeta`)](./d00_core.md#metadata-inputmeta)                                                                                                                                                  |
| Dosya alanı, `_Plus` / `_Minus`, gölge alanlar                          | [`d00_core.md` — Dosya alanı ve gölge alanlar](./d00_core.md#dosya-alanı-ve-gölge-alanlar)                                                                                                                                  |
| `toPbPayload`, `throwFormError`, `throwError`                           | [`d00_core.md` — Yardımcılar](./d00_core.md#yardımcılar)                                                                                                                                                                    |
| `form` vs `command`                                                     | [`d00_core.md` — Ne zaman `form`, ne zaman `command`?](./d00_core.md#ne-zaman-form-ne-zaman-command)                                                                                                                        |
| `form.for(key)`                                                         | [`d00_core.md` — `form.for(key)` neden gerekli?](./d00_core.md#formforkey-neden-gerekli)                                                                                                                                    |
| `createFormSave`                                                        | [`d00_core.md` — Gönderim akışı (`createFormSave`)](./d00_core.md#gönderim-akışı-createformsave)                                                                                                                            |
| `useFormField`, `form_inputs`                                           | [`d00_core.md` — Form sarmalayıcıları (form_inputs)](./d00_core.md#form-sarmalayıcıları-form_inputs)                                                                                                                        |
| Doğrulama katmanları, `err_*` çeviri anahtarları                        | [`d00_core.md` — Doğrulama katmanları ve hata mesajları](./d00_core.md#doğrulama-katmanları-ve-hata-mesajları)                                                                                                              |
| Saat dilimi (`config.timezone`, `Date` vs `Datetime`)                   | [`d00_core.md` — Kurallar ve tuzaklar](./d00_core.md#kurallar-ve-tuzaklar), [`d01_datatable.md` — Kolonlar](./d01_datatable.md#kolonlar)                                                                                    |
| `ListState` / `createList`, `updatesWith` (optimistik)                  | [`d01_datatable.md` — ListState (`createList`)](./d01_datatable.md#liststate-createlist)                                                                                                                                    |
| `defineTable`, `columnsFor<Item>()`, `defaultSort`                      | [`d01_datatable.md` — Tablo tanımı (`defineTable`)](./d01_datatable.md#tablo-tanımı-definetable)                                                                                                                            |
| `defineFilters`, `FilterBar`                                            | [`d01_datatable.md` — Filtreler (`defineFilters`, `FilterBar`)](./d01_datatable.md#filtreler-definefilters-filterbar)                                                                                                       |
| Hücre düzenleme (`createCellEdit`, `validateCell`)                      | [`d01_datatable.md` — Hücre düzenleme](./d01_datatable.md#hücre-düzenleme)                                                                                                                                                  |
| Satır silme (`createRowDelete`)                                         | [`d01_datatable.md` — Satır silme (`createRowDelete`)](./d01_datatable.md#satır-silme-createrowdelete)                                                                                                                      |
| Satır seçimi, hücre aralığı, kopyala/yapıştır                           | [`d01_datatable.md` — Satır seçimi](./d01_datatable.md#satır-seçimi), [Hücre aralığı](./d01_datatable.md#hücre-aralığı-ve-çoklu-seçim), [Kopyalama ve yapıştırma](./d01_datatable.md#kopyalama-ve-yapıştırma)               |
| Çoklu sıralama (`parseSort`, `isValidSort`)                             | [`d01_datatable.md` — Sıralama](./d01_datatable.md#sıralama)                                                                                                                                                                |
| Footer hesapları (`sum`, `avg`, `count`, `aggregate`)                   | [`d01_datatable.md` — Footer](./d01_datatable.md#footer)                                                                                                                                                                    |
| Tablo snippet'leri (`headerRow`, `dataRow`, `footerRow`, `contextMenu`) | [`d01_datatable.md` — Render'ın tam kontrolü (snippet'ler)](./d01_datatable.md#renderın-tam-kontrolü-snippetler)                                                                                                            |
| `table.helpers` (`bind:this`)                                           | [`d01_datatable.md` — Dışarıdan erişim (`bind:this`)](./d01_datatable.md#dışarıdan-erişim-bindthis)                                                                                                                         |
| DataTable tema değişkenleri (`--dt-*`)                                  | [`d01_datatable.md` — Tema (CSS değişkenleri)](./d01_datatable.md#tema-css-değişkenleri)                                                                                                                                    |
| Uygulama iskeleti, ekran boyutları, `Page` şablonu                      | [`d02_layout.md` — Yerleşim](./d02_layout.md#yerleşim)                                                                                                                                                                      |
| Menü verisi (`acl_resources`), `NavTree`, breadcrumb, Ctrl+K            | [`d02_layout.md` — Menü verisi](./d02_layout.md#menü-verisi), [Konum çubuğu](./d02_layout.md#konum-çubuğu-breadcrumb), [Menüde arama](./d02_layout.md#menüde-arama-ctrlk), [Menü ağacı](./d02_layout.md#menü-ağacı-navtree) |
| Yeni sayfa / modül ekleme                                               | [`d02_layout.md` — Yeni sayfa ya da modül eklemek](./d02_layout.md#yeni-sayfa-ya-da-modül-eklemek)                                                                                                                          |
| Renk paleti, anlamsal renkler, koyu tema, yüksek kontrast               | [`d02_layout.md` — Renk sistemi](./d02_layout.md#renk-sistemi)                                                                                                                                                              |
| Uygulama ayarları (`sys_settings`), dil/tema çerezleri, bakım modu      | [`d02_layout.md` — Uygulama ayarları](./d02_layout.md#uygulama-ayarları)                                                                                                                                                    |
| `requirePermission`, `getMyAccess`, `can`, `resolvePermissions`         | [`d02_layout.md` — Yetki sistemi](./d02_layout.md#yetki-sistemi), [Uygulanması (3c)](./d02_layout.md#uygulanması-3c)                                                                                                        |
| Yetki matrisi (3d), Kaynaklar ve İşlemler (3e)                          | [`d02_layout.md` — Yetki ekranı (3d)](./d02_layout.md#yetki-ekranı-3d), [Kaynak ve işlem düzenleme (3e)](./d02_layout.md#kaynak-ve-işlem-düzenleme-3e)                                                                      |
| `search_label` ve Türkçe arama normalizasyonu                           | [`d02_layout.md` — `label` ve `search_label` (Türkçe arama)](./d02_layout.md#label-ve-search_label-türkçe-arama)                                                                                                            |
| Toast (`createToaster`, `add`, `update`, `promise`, `top-layer`)        | [`d03_toast_tooltip.md` — Toast](./d03_toast_tooltip.md#toast)                                                                                                                                                              |
| Tooltip (`tooltip`, `tooltipDelegate`, CSS anchor positioning)          | [`d03_toast_tooltip.md` — Tooltip](./d03_toast_tooltip.md#tooltip)                                                                                                                                                          |
| Ertelenen işler (4c), açık kararlar                                     | [`todo.md` — Kararlar](./todo.md#kararlar), [Yetki](./todo.md#yetki)                                                                                                                                                        |
| Kurulum, `npm run pb`, `npm run dev`, hazır hesaplar, portlar           | [`d04_getting_started.md` — Hızlı başlangıç](./d04_getting_started.md#hızlı-başlangıç), [Hazır hesaplar](./d04_getting_started.md#hazır-hesaplar)                                                                           |
| Dağıtım, Docker Compose, Coolify, `.env.production`, yedekleme          | [`d05_deployment.md` — Hazır hesaplar: ilk iş](./d05_deployment.md#hazır-hesaplar-ilk-iş), [Docker Compose ile kurulum](./d05_deployment.md#docker-compose-ile-kurulum)                                                     |
