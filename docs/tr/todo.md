# Yapılacaklar

Ertelenen işler ve açık konular. Bir iş yapılınca buradan silinir (geçmişi `CHANGELOG.md` ve git'te kalır). Yeni madde eklerken **neden** ertelendiğini ve **nereye** dokunulacağını yazın.

## Kararlar

- **Demo ve kurulabilir altyapı:** bu uygulama hem demo hem de ileride doğrudan kurulacak başlangıç altyapısı. Kararlar ikisine birden uymalı.
- **PocketBase portu üretimde açık:** demo için böyle kalır. Yönetim paneli Cloudflare Access ile korunur (kayıtlı e-postaya kod). Uygulama PocketBase'e iç ağdan (`s_pocketbase`) bağlanır; tarayıcı PocketBase'e gitmez (dosyalar `/app-logo` gibi sunucu üzerinden).
- **`.env.*` dosyaları git'te kalır:** içlerinde sır yok (port, adres, saat dilimi); kural: bu dosyalara sır yazılmaz.
- **SSR yalnızca uygulamada (`(app)`) kapalı** (alpha.290): tanıtım ve giriş sayfaları sunucuda çizilir.
- Denetim (2026-12-03) Aşama 1–4 tamamlandı (alpha.285–289); ayrıntı `CHANGELOG.md`.

## Markalama ve özel uygulama

Ertelendi (2026-12-04); önce altyapı olgunlaşacak.

- **Alan adları (2026-12-08 karar):** public uygulama `slc.web.tr` (`.env.production` `ORIGIN`); `sveltekitpocketbase.tr` → 301 `slc.web.tr` (Cloudflare yönlendirme kuralı, yol ve sorgu korunur; uygulamada kod yok); `slcwork.tr` özel iş uygulaması. Öneri olarak kalan: ürün adı "SLC Web Applications", `slc.tr` marka çatısı.
- **Sürüm:** bugün `0.2.0-alpha.x`; ilk kararlı sürüm `0.2.0` olmalı (`0.1.0` semver'de geriye gider). Sürümler git etiketiyle (`v0.2.0`) yayımlanır; CHANGELOG'a "Yükseltme notları" bölümü.
- **Özel depo modeli (kullanıcı kararı):** özel depo (ör. `slc-work`) public deponun tamamını içerir; public dosyalara dokunulmaz, güncellemeler `upstream` remote'undan `.update/update.sh vX.Y.Z` ile alınır (merge `-X theirs` + overlay/patch + check/build + commit; ayrıntılar `.update/README.md`). İş koduna ait her şey ayrı klasörlerde:
  - `src/routes/(app)/app/slc-work/`
  - `src/lib/slc-work/`
  - PocketBase migration'ları: yeni dosyalar (zaman damgası çakışmaz), koleksiyon öneki (ör. `work_`).
  - `git subtree` değerlendirildi, uygun değil: public kodu bir alt klasöre (`--prefix`) koyar, kökü desteklemez; oysa SvelteKit `package.json`, `src/routes` ve migration klasörünün kökte olmasını, `slc-work` klasörlerinin de public ağacın içinde olmasını gerektirir. Geri gönderme (`subtree push`) özelliğine de ihtiyaç yok (public dosyalara dokunulmuyor). Upstream remote + merge aynı işi daha sade yapar.
- **Özel depoda farklı olan public dosyalar (2026-12-07: özel depo `slcwork.tr` açıldı; `.update/` yalnızca orada, git'te normal izlenir; public depoda yok):** elle değil, `.update/overlay/` (tüm dosya: resim, compose) ve `.update/patches/` (anahtar bazında: `.env*`, JSON/webmanifest, TS nesnesi; dil dosyaları dahil) ile tanımlanır, her güncellemeden sonra upstream sürümünün üzerine yeniden uygulanır. `merge=ours`/`rerere` planı bunun yerine geçti. Hangi dosyaların ele alınacağı `.update/README.md` → "Hangi dosyalar?".
- **Amaç (kullanıcı kararı):** özel uygulama yalnızca kullanıcının kendi işi için; public altyapının araçlarını gerçek işte denemenin yolu. Pano kartları (`features.ts`) ve tanıtım sayfası özel depoda değiştirilmez; ek kayıt noktası **gerekmez**. Dil dosyası, env, manifest gibi küçük farklar `.update/patches` ile yapılır. Menü veriden (`acl_resources`) geldiği için iş modüllerinin menüsü migration ya da yetki ekranıyla eklenir; çevrilmemiş başlık sorun değil.
- **Public depoda yapılacak tek şey:** ~~kısa bir "Kendi uygulamanı kur ve güncelle" belgesi~~ → yok: belge özel depodaki `.update/README.md` (ilk kurulum, güncelleme, overlay/patch, `slc-work` klasörleri).
- **Coolify (slcwork.tr, 2026-12-07 yayında):** ayrı proje, özel depo için GitHub App, ayrı PocketBase volume'u, Cloudflare Access (pb.slcwork.tr). Değişkenler yalnızca `.env.production`'dan (compose `env_file`); Coolify'da değişken tanımlanmaz, boş bir Coolify değişkeni dosyadakini ezer (ör. boş `BODY_SIZE_LIMIT` → her POST 413). Yapılacak: gerçek veri için yedek (S3). Özel depoda da main'e push yayına alır: merge yerelde test edilmeden push edilmez.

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

## DataTable

- **Ara sıra kırılan test (yük altında):** `form-inputs.spec.ts` "tüm alanlar kaydedilir…": Simple CRUD'da metin filtresiyle arama yapılınca liste süzülmemiş geliyor (1 yerine 30 satır). 2026-11-28'de iki kez görüldü; 2026-12-03'te dokuz tam koşuda görülmedi. Filtre uygulanmadan aramanın gitmesi ya da yeni sorgunun eski sorgunun sonucunu göstermesi olabilir; tekrar görülürse incelenmeli.

## Tasarım

- **Renk sistemi, isteğe bağlı kalanlar** (ihtiyaç doğunca; sistem: [d02_layout.md — Renk sistemi](./d02_layout.md#renk-sistemi)): `forced-colors` (yalnızca zemin rengiyle anlam taşıyan öğeler: Bool, seçili öğe, rozet), JS'siz sistem teması (`color-scheme: light dark` + üç durumlu tema düğmesi + iki `<meta theme-color media>`), değer ince ayarı, `--neutral-h`.
