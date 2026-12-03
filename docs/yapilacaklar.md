# Yapılacaklar

Ertelenen işler ve açık konular. Bir iş yapılınca buradan silinir (geçmişi `CHANGELOG.md` ve git'te kalır). Yeni madde eklerken **neden** ertelendiğini ve **nereye** dokunulacağını yazın.

## Kararlar

- **Demo ve kurulabilir altyapı:** bu uygulama hem demo hem de ileride doğrudan kurulacak başlangıç altyapısı. Kararlar ikisine birden uymalı.
- **PocketBase portu üretimde açık:** demo için böyle kalır. Yönetim paneli Cloudflare Access ile korunur (kayıtlı e-postaya kod). Uygulama PocketBase'e iç ağdan (`s_pocketbase`) bağlanır; tarayıcı PocketBase'e gitmez (dosyalar `/app-logo` gibi sunucu üzerinden).
- **`.env.*` dosyaları git'te kalır:** içlerinde sır yok (port, adres, saat dilimi); kural: bu dosyalara sır yazılmaz.
- **SSR yalnızca uygulamada (`(app)`) kapalı** (alpha.290): tanıtım ve giriş sayfaları sunucuda çizilir.
- Denetim (2026-12-03) Aşama 1–4 tamamlandı (alpha.285–289); ayrıntı `CHANGELOG.md`.

## Yetki

### Bildirimlerde "Tümünü kaldır": kalan sorular

- **Bugün:** düğme `app.notifications.remove_all` izniyle görünür, sunucu da aynı izni denetler; tarayıcının `confirm()` sorusuyla çalışır ve görünür bildirimleri yalnızca o kullanıcı için gizler (`remove_by+`; kayıt silinmez).
- **Açık sorular:** geri alma ("Kaldırılanlar" görünümü ya da birkaç saniyelik "Geri al" toast'u); `confirm()` yerine uygulamanın onay penceresi (`confirm`, `danger`); herkese giden duyuruları (to boş) yönetici gerçekten silebilmeli mi (kayıt silme, PocketBase `deleteRule`); okunmamışlar da kaldırılsın mı.
- **Nereye dokunulur:** `src/lib/remotes/notifications.remote.ts` (`removeAllNotifications`), `Notifications.svelte`, `sys_notification` kuralları.

### İzin değişikliklerinin açık oturumlara yansıması (Aşama 4c)

- **Durum:** güvenlik günceldir (`requirePermission` her istekte okur); yalnızca arayüz (menü, düğmeler, sayfa koruması) sayfa yenilenene kadar eski izinle çizilir.
- **Plan (2026-11-28'de konuşuldu, ertelendi):**
  - Sunucu: `accessChanges` canlı sorgusu (`query.live`), kullanıcının kendi PocketBase oturumuyla `acl_permissions`, `acl_resources`, `acl_actions`, `acl_roles` ve kendi `sys_users` kaydına abone. PocketBase olayları okuma kurallarına göre süzer: normal kullanıcıya yalnızca kendi, rollerinin ve Herkes satırları gelir. Olaylar ~300 ms biriktirilip tek sinyal.
  - İstemci: `app-layout`'ta tek dinleyici; sinyalde `getMyAccess().refresh()` (senkron `.current` okunduğu için güvenli). Ek olarak sekme odaklanınca bir kez tazele.
  - Bildirim akışının kuralları: bileşen kapanınca akışı kapat, 240 sn'de yeniden bağlan, arka plan çağrısını oturum yenileme istisnasına ekle (`authRefresh.ts`).
  - Bulunulan sayfanın erişimi kalkarsa hemen 403 görünümü + "Yetkileriniz güncellendi" bildirimi.
  - Sınır: normal kullanıcı rolleri okuyamadığı için rolün pasif yapılması canlı gelmez (odaklanmada yakalanır).
  - Test: iki tarayıcı oturumu; superuser hedefe engel yazar, hedefin açık sayfasında yenilemeden menü bağlantısı kaybolur ve sayfa 403 olur.

### Diğer

- **`getAcl()` önbelleği yok:** her korunan remote çağrısında PocketBase'e 4 okuma (yalnızca aynı istek içinde paylaşılır: `server/acl.ts`, `WeakMap`). Gerekirse kısa süreli (ör. 30 sn) kullanıcı bazlı önbellek; yetki ekranındaki yazma önbelleği temizler.

## Form ve girdiler

- **Form `markClean` effect'i:** kayıttan sonra formu temiz duruma döndüren `$effect` (`Form.svelte`) yerine bir `onsave` olayı. Bugünkü kullanım sorun çıkarmıyor; bekleniyor.
- **`getSingleRelationSelectedList` kaldırılması:** artık hiçbir bileşen kullanmıyor (yalnızca tanımı, `relations.remote.ts`); silinebilir.

## DataTable

- **Ara sıra kırılan test (yük altında):** `form-inputs.spec.ts` "tüm alanlar kaydedilir…": Simple CRUD'da metin filtresiyle arama yapılınca liste süzülmemiş geliyor (1 yerine 30 satır). 2026-11-28'de iki kez görüldü; 2026-12-03'te dokuz tam koşuda görülmedi. Filtre uygulanmadan aramanın gitmesi ya da yeni sorgunun eski sorgunun sonucunu göstermesi olabilir; tekrar görülürse incelenmeli.
- **Hücre düzenleme 2. ve 3. adımlar** (`docs/d01_datatable`). _(2026-12-03: d01'de bu adımların karşılığı yok; neyi kastettiği netleşmeli.)_

## Veri

- **`search_label` toplu yeniden hesaplama:** hook'tan önce oluşturulmuş kayıtlarda `search_label` boş. 2026-12-03: `demo_crud`'da ~19.984 kaydın 19.983'ünde boş (`sys_users`'ta boş yok). Toplu güncelleme `updated` tarihlerini değiştireceği için yapılmadı.

## Tasarım

- **Renk sistemi, isteğe bağlı kalanlar** (ihtiyaç doğunca; sistem `docs/d02_layout` "Renk sistemi"): `forced-colors` (yalnızca zemin rengiyle anlam taşıyan öğeler: Bool, seçili öğe, rozet), JS'siz sistem teması (`color-scheme: light dark` + üç durumlu tema düğmesi + iki `<meta theme-color media>`), değer ince ayarı, `--neutral-h`.
