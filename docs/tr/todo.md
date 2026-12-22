# Yapılacaklar

Ertelenen işler ve açık konular. Bir iş yapılınca buradan silinir (geçmişi `CHANGELOG.tr.md` ve git'te kalır). Yeni madde eklerken **neden** ertelendiğini ve **nereye** dokunulacağını yazın.

## Kararlar

- **Demo ve kurulabilir altyapı:** bu uygulama hem demo hem de ileride doğrudan kurulacak başlangıç altyapısı. Kararlar ikisine birden uymalı.
- **`.env.*` dosyaları git'te kalır:** içlerinde sır yok (port, adres, saat dilimi); kural: bu dosyalara sır yazılmaz.
- **SSR yalnızca tanıtım sayfasında açık** (alpha.290, giriş alpha.335): giriş (`(auth)`) ve uygulama (`(app)`) tarayıcıda çizilir (`ssr = false`).
- Denetim (2026-12-03) Aşama 1–4 tamamlandı (alpha.285–289); ayrıntı 0.2.0 öncesi CHANGELOG'da (`git show 7348b07:CHANGELOG.md`).
- **Sürüm:** ilk kararlı sürüm `0.2.0`; geliştirme sürümleri bir sonraki yamanın alfası (`0.2.x-alpha.N`). Sürümler git etiketiyle (`v0.2.0`) yayımlanır; kırıcı değişiklik CHANGELOG'da yükseltme notuyla.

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
  - Sınır: kullanıcı kendi rollerini okur, rol değişikliği canlı gelir; ama tek aktif rolü pasif yapılırsa okuma kuralı da kapanır ve olay gelmez (odaklanmada yakalanır).
  - Test: iki tarayıcı oturumu; superuser hedefe engel yazar, hedefin açık sayfasında yenilemeden menü bağlantısı kaybolur ve sayfa 403 olur.

### Diğer

- **`getAcl()` önbelleği yok:** her korunan remote çağrısında PocketBase'e 4 okuma (yalnızca aynı istek içinde paylaşılır: `server/acl.ts`, `WeakMap`). Gerekirse kısa süreli (ör. 30 sn) kullanıcı bazlı önbellek; yetki ekranındaki yazma önbelleği temizler.

## Form ve girdiler

- **Form `markClean` effect'i:** kayıttan sonra formu temiz duruma döndüren `$effect` (`Form.svelte`) yerine bir `onsave` olayı. Bugünkü kullanım sorun çıkarmıyor; bekleniyor.

## DataTable

- **Ara sıra kırılan test (yük altında):** `form-inputs.spec.ts` "tüm alanlar kaydedilir…": Simple CRUD'da metin filtresiyle arama yapılınca liste süzülmemiş geliyor (1 yerine 30 satır). 2026-11-28'de iki kez görüldü; 2026-12-03'te dokuz tam koşuda görülmedi. Filtre uygulanmadan aramanın gitmesi ya da yeni sorgunun eski sorgunun sonucunu göstermesi olabilir; tekrar görülürse incelenmeli.

## Tasarım

- **Renk sistemi, isteğe bağlı kalanlar** (ihtiyaç doğunca; sistem: [d02_layout.md — Renk sistemi](./d02_layout.md#renk-sistemi)): `forced-colors` (yalnızca zemin rengiyle anlam taşıyan öğeler: Bool, seçili öğe, rozet), JS'siz sistem teması (`color-scheme: light dark` + üç durumlu tema düğmesi + iki `<meta theme-color media>`), değer ince ayarı, `--neutral-h`.
