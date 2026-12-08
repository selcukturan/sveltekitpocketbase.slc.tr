<!-- markdownlint-configure-file { "MD024": { "siblings_only": true } } -->

# Değişiklik Günlüğü

Bu projedeki önemli değişiklikler bu dosyada tutulur.

Biçim [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) yapısını temel alır.
Sürüm numaraları `package.json` içindeki `version` alanını izler
(`0.2.0-alpha.N`; arayüzde `config.version`, `v` önekiyle). Ara sürümlerin çoğu yalnızca sürüm artırımı olduğu için
kayıtlar konu başlıklarına göre gruplanmıştır.

## [Yayınlanmamış]

### Eklendi

- Sayfa başlıklarında **Belge** ve **Kod** bağlantıları (Veri Tablosu ve
  Geliştirme sayfaları; ayarlarda yok). Belge GitHub'daki belgenin seçili
  dildeki sürümüne ve o dildeki başlığına, Kod sayfanın klasörüne gider.
  Eşleme tek yerde: `src/lib/app/docs.ts`; `Page.Header.Title` kendiliğinden
  gösterir, başlığı olmayan sayfalar `Page.Header.Links` ile ekler. Belgesi
  olmayan sayfalarda (Bildirimler, İkonlar vb.) yalnızca Kod.
- Belgeler iki dilli: `docs/tr/` ve `docs/en/` aynı dosya adlarıyla, her dilde
  fihrist (`README.md`), başlık eşleme tablosu `docs/ANCHORS.md`. Dosya
  adlarından tarih kaldırıldı (`d00_core.md` …), `yapilacaklar.md` →
  `todo.md`.

- Bildirimler: canlı bağlantı 3 sn'den uzun koparsa zil soluklaşır ve sol
  altında uyarı işareti çıkar (erişilebilir adında ve ipucunda "Canlı bağlantı
  yok"); panelde "yeniden bağlanılıyor" notu ve düğmesi. Kopukken 15 sn'de bir,
  sekmeye dönülünce hemen kendiliğinden yeniden bağlanır (önceden akış bitince
  ya da sunucu hatasında 240 sn'lik periyodik bağlanmaya kadar kopuk kalıyordu).
  Test `notifications-live.spec.ts`.
- Olaylar demosu: günlükte "Temizle" düğmesi.

- Veri Tablosu → Demolar: her DataTable özelliği ayrı sayfada (Temel
  Kullanım, Kolonlar, Esnek Genişlik, Sıralama ve Sayfalama, Filtreler, Seçim,
  Klavye ve Kopyalama, Hücre Düzenleme, Satır Eylemleri, Footer, Görünüm,
  Snippet'ler, Olaylar, Dışarıdan Erişim). Başlıkta açıklama ve belgedeki
  bölümün bağlantısı (`DemoPage.svelte`). Test `datatable-demos.spec.ts`.
- "10.000 kayıt ekle" (Basit CRUD ve demo başlıkları): `demo_crud`'a rastgele
  kayıt (`src/lib/remotes/demo.remote.ts`, Batch API). Kaynak `demo.seed`
  kimseye verilmez; yalnızca developer ve system rolleri görür ve çalıştırır.
- E2E: `auth.setup.ts` `demo_crud`'da 1000'den az kayıt varsa 10.000 kayıt
  ekler (tablo testleri büyük listeye dayanıyordu; temiz kurulumda da geçer).
  Üreteç ortak: `src/lib/app/demo-data.ts`.

- Menü ağacı, sayfa dışarıdan seçilince (arama, konum çubuğu, kart) o sayfanın
  yolundaki kapalı grupları açar ve bağlantıyı ağacın görünür alanına kaydırır
  (ilk yüklemede, mobil menüde ve tablet panelinde de). Kullanıcı bulunduğu
  sayfanın grubunu bilerek kapatırsa geri açılmaz. Kaydırma Tab'in başlangıç
  noktasını değiştirmez (ilk Tab yine "İçeriğe geç").

- Geliştirme → Ağaç Örneği: dört seviye iç içe grup (her grupta giriş ve
  örnek sayfa), menü ağacının derin görünümünü denemek için (migration
  `1795740009_developments_tree_demo.js`, test `menu-tree-deep.spec.ts`).

- Klavyeyle gezinme: ilk Tab "İçeriğe geç" (içeriğe 2 Tab; Basit CRUD'da
  önceden 21); sayfa değişince odak içerikte (Tab menüden değil içerikten
  başlar); F6 / Shift+F6 ile üst çubuk, ray, menü ağacı ve içerik arasında
  (son bölgeden sonra tarayıcıya bırakılır; odak hapsedilmez). Tablo kolon
  başlıkları Tab sırasında değil (Basit CRUD'da 10 durak azaldı): veride ilk
  satırda ↑ başlığa, ← → başlıklar arası, Enter sıralar, ↓/Esc veriye. Raydaki
  logo Tab sırasından çıktı (aynı yere giden "Ana Sayfa" kalır). Tabloda Tab
  hücreden hücreye değil, tablodan çıkar (düzenlerken kaydedip yana geçer;
  hücreler arası oklarla). F6 ray ve menü ağacında bulunulan sayfaya gider
  (gizle/göster düğmesine değil); tarayıcı çubuğundan F6 ile dönünce ilk
  bölgeden sürer (önceden içerik ile tarayıcı arasında gidip geliyordu).
  "İçeriğe geç" sabit konumda (içeriği aşağı itmiyor); ray ve ağacın ilk
  öğesinin odak halkası artık kesilmiyor. Tabloya klavyeyle ilk gelişte görünen ilk
  satırın ilk hücresi aktif olur: görünür odak hücrenin çerçevesi (önceden
  tablonun kendi çerçevesi yapışkan başlığın altında kalıp yalnızca sağda ve
  altta görünüyordu).

- Yükleniyor göstergesi `Spinner` (marka renginde dönen halka, kısa gecikmeyle
  belirir, ekran okuyucuya "Yükleniyor"). Şablonların `boundary` bekleme
  görünümü artık metin değil ortalanmış spinner: kayıt drawer'ı, sayfa ve
  panel ilk yüklemede; drawer başlığında küçük.

- Üst çubukta yenile, bildirimler ve dil düğmeleri de yetkiler gelene kadar
  yerlerinde iskelet gösterir (önceden sonradan beliriyordu; izni olmayan
  düğmenin yeri yetkiler gelince kalkar).

- Üst çubukta kullanıcı menüsü, kullanıcı bilgisi gelene kadar avatar yerinde
  iskelet gösterir: önceden menü bilgiyi beklerken hiç çizilmiyor, sonra
  boşluktan beliriyordu (yanıp sönme).

- Uygulama özellik izinleri: üst çubuktaki Yenile `app.refresh`, bildirim
  panelindeki "Tümünü kaldır" `app.notifications.remove_all` (sunucuda da
  denetlenir). Migration `1795740008_app_features.js` ikisini Herkes → erişim
  ile ekler (bugünkü davranış).

- Üst çubukta "Yenile" düğmesi: sayfanın `load`'ları ve etkin uzak sorguları
  yeniden çalışır (`refreshAll`); tam yenileme değildir, açık drawer, filtre ve
  form durumu korunur. Uygulama kabuğunda tarayıcının aşağı çekip yenilemesinin
  yerine geçer.

- Tablo footer metinleri çevrilir: metin bir çeviri anahtarıysa seçili dile
  çevrilir, değilse olduğu gibi gösterilir. Hazır anahtarlar `dt_footer_sum`
  (Toplam), `dt_footer_avg`, `dt_footer_min`, `dt_footer_max`,
  `dt_footer_count`; Basit CRUD ve Veri Tablosu sayfaları bunları kullanır
  (önceden İngilizcede de Türkçe kalıyordu).

- Toaster seçeneği `dedupe` (varsayılan açık): kapatılınca aynı mesaj
  birleştirilmez, her bildirim ayrı toast. Drawer'ın kendi toaster'ı artık
  birleştirmez.

- Menü genişliği bölücüsü fareyle üzerine gelince ve sürüklerken marka renginde
  kalın çizgi olur (ağaç aç/kapat düğmesinin hover rengiyle aynı; önceden
  yalnızca klavye odağında). Kısa gecikmeyle: fare üzerinden geçerken yanıp
  sönmez.

- Belge: `docs/d03_toast_tooltip_2026-11-29.md` (toast ve tooltip: API,
  seçenekler, davranış, erişilebilirlik, üst katman, tarifler, testlerde
  kullanım). README belge listesine d02 (yerleşim, yetki, renkler, ayarlar) ve
  d03 eklendi.

- Toast'lar üst katmanda: toaster kabı popover olarak açılır, açık diyalog,
  drawer ve açılır panellerin üstünde görünür. Modal diyalog açıkken diyaloğun
  içine taşınır; böylece düğmeleri tıklanabilir ve duyurusu okunur kalır,
  diyalog kapanınca yerine döner. Demo: Toast sayfasında "Diyalog açıkken".
  Test: `toast.spec.ts`.

- Toast API: `update(id, patch)` ve `promise(p, { loading, success, error })`
  (yükleniyor toast'u işlem bitince aynı yerde başarı ya da hataya döner); aynı
  anda en fazla 3 toast görünür, fazlası kuyrukta sırayla çıkar (`max`
  seçeneği); aynı mesaj tekrar gelirse birleşir (`×n`); süre metin uzunluğuna
  göre uzar (en fazla 15 sn). Demo: Toast sayfasında işlem ve "5 toast birden"
  düğmeleri. Test: `toast.spec.ts`.

- Toast erişilebilirlik ve kararlılık: ekran okuyucu duyurusu sayfada hep
  duran canlı bölgelerden (hatalar öncelikli); aynı `id` ile eklenen toast
  yenisini açmaz, yerinde güncellenir (bildirim akışı artık tek toast
  günceller); süre fare üstünde, klavye odağı içindeyken ve sekme arka
  plandayken durur; eylem düğmeli toast kendiliğinden kapanmaz; varsayılan
  süreler uzadı (başarı 4, bilgi/uyarı 6, hata 8 sn); hareketi azalt tercihine
  uyulur; hata toast'undaki yinelenen "Kapat" eylemi kaldırıldı. Test:
  `toast.spec.ts`.

- Tooltip yenilendi (`src/lib/attachments/tooltip.svelte.ts`, kullanım aynı):
  klavye odağında açılır ve Esc ile kapanır; `role="tooltip"`, metin
  düğmenin adından farklıysa `aria-describedby`; konum CSS anchor positioning
  ile (kaydırmada tetikleyiciye yapışık, sığmazsa karşı tarafa döner, JS konum
  hesabı kalktı); Popover API ile üst katmanda (diyalog, drawer, açılır panel
  içinde de görünür); dokunuşta açılmaz; 400 ms gecikme, komşu tooltip'e
  gecikmesiz geçiş. Demo: 8 konum ve diyalog içi örnek. Test: `tooltip.spec.ts`.

- Geliştirme demoları derlendi ve çevrildi: Girdiler (tekrar eden durum paneli
  `DemoSection` bileşenine; 1160 → 290 satır; bölümler erişilebilir bölge),
  Toast (sayfa ve uygulama toaster'ı, türler ve seçenekler), Toggler (konumlar,
  tetikleyici genişliği, dışarıdan kontrol), İkonlar (arama, tıklayınca
  kullanım satırını kopyalama). Kullanılmayan `AllIcons` kaldırıldı. Test:
  `developments.spec.ts`.

- Uygulama ayarları uygulamaya bağlandı (Ayarlar → Sistem → Uygulama; gruplu
  form): ad ve logo üst çubukta, rayda, sekme başlığında, giriş ve tanıtım
  sayfasında; varsayılan dil ve tema (kullanıcı seçmediyse); bakım modu
  (ayarları güncelleyemeyenler bakım ekranını görür). `sys_settings` tek kayıt,
  sabit id, herkese açık okuma (migration `1795740007_app_settings.js`);
  sunucuda önbellek (`src/lib/server/settings.ts`), logo `/app-logo`
  rotasından. Tema artık yalnızca kullanıcı düğmeye basınca kaydedilir. Belge:
  `docs/d02_layout` "Uygulama ayarları". Test: `app-settings.spec.ts`.

- Geliştirme bölümü yeniden düzenlendi: Bileşenler girişi (bölüm dizini),
  Renkler (anlamsal renkler ve palet), kendine bildirim gönderen Bildirimler
  sayfası, `demo_crud`'a kayıt yapan sade Form sayfası; İpucu, Onay Penceresi,
  Sayfalama ve Drawer demoları uygulama bileşenleriyle ve çevirilerle yeniden
  yazıldı. Adresler sayfa adıyla aynı (`inputs`, `toggler`, `pagination`,
  `form`, `icons`); Remote Functions ve Ağaç sayfaları kaldırıldı (migration
  `1795740006_developments_pages.js`). Test: `developments.spec.ts`.

- Kayıt görüntüleme (`RecordView`): alanlar tablo tanımındaki etiket, sıra ve
  tiple gösterilir (`columns={TABLE.columns}`); tanımda olmayanlar `dt_<alan>`
  çevirisiyle; sistem alanları (`collectionId`, `collectionName`, `expand`,
  `search_label`) gizli.

- Yüksek kontrast desteği: işletim sisteminde "kontrastı artır" açıksa ikincil
  metin, kenarlıklar ve odak halkası koyulaşır (girdi kenarlığı zeminle en az
  3:1). Test: `color-contrast.spec.ts` (yüksek kontrast kipi, iki tema).

- Anlamsal renkler Aşama 4 (temizlik): eski tema sistemi tamamen kaldırıldı.
  Renkler iki dosyada: `s03_palette.css` (ham renkler, renk adlarıyla:
  `--palette-orange-500`, `--palette-night-200`…) ve `s04_semantic.css`
  (roller, `light-dark()`). Numaralı Tailwind renkleri (`bg-surface-100`…),
  `--token-*`/`--provider-*`, `dark:` varyantı ve koyu tema dosyaları yok.
  Kurallar `color-tokens.spec.ts` ile denetlenir; anlatım `docs/d02_layout`
  "Renk sistemi". Görünüm değişmedi.

- Anlamsal renkler Aşama 3 (sayfalar): pano, giriş, tanıtım, ayarlar ve
  geliştirme demoları anlamsal adları kullanır. Geliştirme → Giriş sayfası
  anlamsal renkleri (geçerli temada) ve sabit paleti gösterir. Pano kartlarında
  "Kaynaklar" kehribar, "Bileşenler" nötr tonda (secondary/tertiary yerine).

- Anlamsal renkler Aşama 2 (ortak parçalar): iskelet, girdiler, açılır
  menüler, drawer, DataTable, bildirimler, toast, onay penceresi ve sayfa
  şablonları numaralı renk yerine anlamsal adları kullanır; koyu tema
  yamaları (`.dark` kuralları, `s06_vars.css`) kalktı. `Button` renkleri
  niyet adlı: `accent`, `neutral`, `success`, `warning`, `danger`, `info`
  (secondary/tertiary/quaternary kaldırıldı). Görünüm büyük ölçüde aynı;
  bilerek değişenler: form gönder düğmesi dolu marka rengi, açık temada odak
  halkası daha koyu (WCAG 3:1), koyu temada kenarlıklar biraz daha belirgin,
  ilerleme çubuğu marka renginde.

- Anlamsal renkler (tema sadeleştirme Aşama 0–1, `docs/yapilacaklar.md`
  "Tasarım"): `s06_semantic.css` her rolü iki tema için tek satırda tanımlar
  (`light-dark()`, `oklch()`, saydam tonlar `color-mix(in oklab)`); Tailwind
  sınıfları `bg-canvas`, `bg-card`, `bg-overlay`, `text-fg-muted`,
  `border-line`, `bg-hover`, `bg-accent text-accent-fg`,
  `bg-danger-soft text-danger-text`… Değerler bugünkü renkler; henüz bileşenler kullanmıyor,
  görünüm değişmedi. Test: `color-contrast.spec.ts` (iki temada 41 metin/zemin
  çifti, WCAG oranı).

- Sayfa şablonu (tasarım Aşama 5, tutarlılık): `Page.Header.Title` (başlık ve
  sekme başlığı menüden, seçili dilde), `Page.Main.Index` (bölüm girişi:
  bölümdeki sayfalar izne göre kart olarak) ve `Page.Main.Empty` (boş durum,
  "Yakında"). Grapes, CRUD, Veri Tablosu → Demolar, Ayarlar ve Sistem giriş
  sayfaları bölüm dizini oldu; Kayıtlar ve "Oluştur, Oku, Güncelle, Sil" boş
  durum gösterir. Test: `acl-ui.spec.ts`.

- Tanıtım sayfası (`/`, tasarım Aşama 4): üst çubuk (tema, dil, giriş), hero
  (rozet, başlık, "Demoyu dene" / oturum açıksa "Uygulamaya git", GitHub),
  özellik kartları, teknoloji şeridi, çağrı ve alt bilgi. Özellik listesi pano
  ile ortak (`app/features.ts`). Önceden `/` her zaman `/app`'e yönlendiriyordu.
  Test: `landing.spec.ts`.

- Karşılama panosu (`/app`, tasarım Aşama 3): saate göre selamlama ve tarih
  (tarayıcıda), özet (modül, erişilebilen sayfa, sürüm), "Sayfa ara" ve GitHub
  düğmeleri; öne çıkan bölüm kartları (CRUD, veri tablosu, yetkiler, kaynaklar,
  canlı bildirimler, bileşenler) izne göre süzülür, adresleri veritabanından;
  kısayollar ve ipucu. Ortak kart stili `.slc-card`. `global.openSearch()`
  (arama penceresini sayfalardan açmak için). Eski test düğmeleri Geliştirme →
  Giriş sayfasına taşındı. Test: `acl-ui.spec.ts`.

- Üst çubuk ve kullanıcı menüsü (tasarım Aşama 2): solda odak modu düğmesi ve
  uygulama adı, ortada arama kutusu (Ctrl K), sağda bildirim zili (okunmamış
  rozeti), tema ikon düğmesi ve avatar. Kullanıcı menüsü (`user-menu.svelte`,
  WAI menu deseni, ↑ ↓ Home End, Esc): ad/e-posta, Profilim, Mesajlar,
  Yardım (şimdilik "Yakında"), Ayarlar (erişim varsa), dil (`app.language`),
  geliştirmede yerel veritabanı bağlantısı, sürüm, Çıkış Yap. Sürüm ve
  veritabanı bağlantısı üst çubuktan menüye taşındı; tema anahtarı ikon
  düğmesine dönüştü; ortak `.slc-icon-button`. Yeni ikonlar: bell, mail,
  log_out, circle_help, languages, database. Testler: `user-menu.spec.ts`,
  `acl-ui.spec.ts` (dil seçimi menüde).

- Menüde arama (Aşama 4b): üst çubukta "Ara" düğmesi ve Ctrl+K / ⌘K (geliştirme
  sunucusunda Ctrl+K'yı Vite DevTools yakalar; düğme çalışır). Native `<dialog>`
  içinde WAI combobox + listbox; kullanıcının erişebildiği sayfalar, başlık ve
  yoluyla; Türkçe normalizasyonla arama (başlık, ad, anahtar, yol; tüm kelimeler
  gerekli; başlığı sorguyla başlayan önce); ↑ ↓, Enter, Esc. Pencere ve arka
  plan temaya göre (koyu temada kenarlık ve daha koyu arka plan). Saf arama
  mantığı `app/menu/search.ts`; arama ikonu. Testler: `menu-search.spec.ts`,
  `acl-ui.spec.ts` (erişilemeyen sayfa aramada yok).
- Konum çubuğu (breadcrumb, Aşama 4a): içerik alanının üstünde, her sayfada
  aynı yerde. Yol sayfanın kaynağından köke (`resourceTrail`; menüde gizli ve
  alt adresli sayfalarda da doğru); modül ilk erişilebilir sayfasına gider, grup
  bağlantısız, son öğe bulunulan sayfa (`aria-current`); dar ekranda son iki
  öğe. `<nav aria-label="Konum">`. Testler: `navigation.spec.ts`,
  `acl-access.spec.ts`.
- Kaynak ve işlem düzenleme ekranı (Aşama 3e, Ayarlar → Sistem → Kaynaklar):
  kaynaklar tablosu (ağaç sırası; ad, ikon, adres, eşleşme, sıra, aktif, gizli
  hücrede; üst kaynak ve işlemler drawer formunda; anahtar ve tür oluşturulduktan
  sonra sabit) ve işlemler tablosu (ad, sıra, kullanım). Kurallar sunucuda
  (`checkResource`): adres gerçek bir sayfa olmalı (`server/routes.ts`,
  `import.meta.glob`), tür/ağaç kuralları, modülde ikon, sayfa ve özellikte
  erişim işlemi; alt kaynağı olan kaynak, `access` ve kullanılan işlem
  silinemez. Yazmalar batch API ile; menü aynı yanıtta tazelenir. Migration
  `1795740005`: `settings.system.resources` (Herkes → erişim, görüntüleme;
  Admin, Super Admin → oluşturma, güncelleme, silme). Testler:
  `acl-resources.spec.ts`; ortak yardımcılar `tests/e2e/helpers/pb-admin.ts`.
- Yetki ekranı (Aşama 3d, Ayarlar → Sistem → Yetkiler): özne seçimi (Herkes,
  rol, kullanıcı), kaynak × işlem matrisi; hücreye tıklamak durumu değiştirir
  ve kaydeder (kullanıcı: Belirtilmemiş → İzin → Engel; rol ve Herkes:
  Belirtilmemiş ↔ İzin). Belirtilmemiş hücrede etkin sonuç önizlenir
  (`resolvePermissions` tarayıcıda). `getPermissionData` (`view`),
  `setPermission` (`update`; işlem kaynakta tanımlı olmalı, engel yalnızca
  kişisel). Üst çubukta bildirimler ve dil düğmesi `app.notifications` /
  `app.language` iznine bağlı. Migration `1795740004`: admin ve üstü roller
  kullanıcıları listeleyebilir; `settings.system.permissions` kaynağı (Herkes →
  erişim, görüntüleme; Admin, Super Admin → güncelleme). Testler:
  `acl-admin.spec.ts` (geçici yönetici ve hedef kullanıcıyla: kişisel engel
  sunucuda 403, menü budanması, rolde engel yok).
- Yetkinin uygulanması (Aşama 3c): sunucuda `getAcl()` (istek başına bir kez,
  kullanıcının oturumuyla) ve `requirePermission(key, action)` (oturum yoksa
  girişe yönlendirir, izin yoksa 403); istemcide `getMyAccess()` query'si.
  Menü veritabanından (`buildAppMenu`; başlık `menu.<key>` çevirisi, yoksa
  `label`); raydaki modül bağlantısı ilk erişilebilen sayfaya gider; erişilemeyen
  ya da kaynağı olmayan sayfada sayfa yerine 403 görünümü (`Forbidden`).
  Simple CRUD remote'ları işlem bazında (`list`, `view`, `create`, `update`,
  `delete`), uygulama ayarları `view` / `update` denetler; düğmeler `can()` ile
  gizlenir, güncelleme izni yoksa hücreler düzenlenemez. Migration
  `1795740003`: Herkes → her kaynağın tanımlı tüm işlemleri (bugünkü davranış
  korunur). Testler: `acl-ui.spec.ts`.
- Yetki çekirdeği (Aşama 3b, saf: `src/lib/app/acl/access.ts`):
  `resolvePermissions` (kişisel satır rolü ezer; aktif rollerden biri allow;
  rol deny'ı yok sayılır; Herkes; varsayılan kapalı; access yoksa diğer
  işlemler yok; developer/system her şeye izinli), `can`,
  `findPageResource` / `canAccessPage` (birebir, sonra `prefix`; kaynağı
  olmayan sayfa kapalı), `buildAccessMenu`. `tree.ts`: `pruneTree`,
  `firstHref`. Testler: `acl-access.spec.ts` (tarayıcısız); gerçek veriyle
  `(app)` altındaki her sayfanın bir kaynakla eşleştiği ve demo kullanıcının
  hepsine eriştiği (`acl-data.spec.ts`).
- Yetki sistemi (Aşama 3a, veritabanı): `acl_actions` (işlem kataloğu),
  `acl_resources` (menü ve uygulama özellikleri; ağaç), `acl_permissions` (bir
  satır = kaynak + işlem + rol/kullanıcı/Herkes + allow/deny; tekil hücre,
  cascade). Okuma giriş yapmış kullanıcı (izinlerde yalnızca kendi, rolleri ve
  Herkes satırları), yazma yönetici rolleri. Tohum verisi: 7 işlem, menüdeki
  sayfalar + `app.language`, `app.notifications`; her sayfaya Herkes → erişim
  (bugünkü davranış). Migration'lar `1795740001_created_acl.js`,
  `1795740002_initial_acl_data.js`; tipler yeniden üretildi.
- PocketBase hook: `label` ve `search_label` alanı olan her koleksiyonda
  `search_label` kayıtta `label`'dan üretilir (Türkçe arama); izinlerde
  `label` ilişkilerden ("Rol · Kaynak · İşlem"). Hook kopyası ile
  `normalizeStringForTurkishSearch` eşitliği testli (`search-label.spec.ts`).
  Yetki verisi testi: `acl-data.spec.ts`.
- Layout (Aşama 2): ekran boyutu `MediaQuery` ile (`global.screen`). Tablette
  ağaç içeriğin üstünde panel (varsayılan kapalı; gezinme, Esc, dışarı
  tıklama kapatır). Mobilde ray gizli, üst çubukta menü düğmesi, soldan
  drawer (`<dialog>`: modüller + seçili modülün ağacı). İçerik her boyutta
  aynı yerde: ekran boyutu değişince sayfa yeniden kurulmaz. Ağaç genişliği,
  gizli/açık durumu ve açık gruplar `localStorage`'da (`slc:layout`). Split
  pane bölücüsü klavyeyle (oklar, Shift, Home/End) taşınır, çift tık
  varsayılana döner, `role="separator"`. Testler: `navigation.spec.ts`.
- Menü: tek menü ağacı (`src/lib/app/menu/menu.ts`), ileride PocketBase
  koleksiyonuyla aynı biçimde (düz kayıtlar, `parent_id`, çeviri anahtarı
  başlıklar, `sort`). Kökler modül rayında, altı aktif modülün menü ağacında.
  `tree.ts` (saf): `buildTree`, `findActivePath` (en uzun eşleşme). Ağaç
  bileşeni `NavTree`: sınırsız derinlik, açılır/kapanır gruplar
  (`aria-expanded`), tercih modül değişince korunur. Testler:
  `menu-tree.spec.ts` (tarayıcısız; her menü bağlantısının sayfası var mı),
  `navigation.spec.ts`.
- DataTable: kopyalamadan sonra tablonun sağ üstünde "Kopyalandı"
  bildirimi (yukarıdan kayarak gelir, 2,5 sn sonra gider; kısmi kopyada uyarı
  renginde, 5 sn; `role="status"`). Simple CRUD sayfasındaki `onCopy` toast'ı
  kaldırıldı; `onCopy` ek iş için duruyor.
- Test: uygulama ayarları sayfası (`settings.spec.ts`): değişince düğmeler
  açılır, Sıfırla geri alır, kayıttan sonra form temiz (`markClean`), değer
  yenilemede kalıcı; eski ad geri yazılır. Yanlışlıkla eklenmiş geçici
  `zz-probe-tmp.spec.ts` kaldırıldı.
- DataTable: aktif satır (aktif hücrenin satırı) renkleniyor
  (`--dt-row-active`, primary %11): işlem yapılan satır gözle izlenir. Seçili
  satır ve hücre aralığı rengi bunun üzerinde.
- Form: `formInput.createFormSave({ list | updates, drawer, onSuccess, onError })`
  kaydetmeyi sayfadan alır: gönderim, sorguları tazeleme, drawer'ı onay
  sormadan kapatma, bildirim. `form.enhance(save)` olarak verilir. Simple CRUD
  ve uygulama ayarları sayfası kullanıyor.
- DataTable: `dt.createRowDelete({ list, remove, onSuccess, onError })` satır
  silmeyi sayfadan alır: onay sorusu, silme, listeyi tazeleme, silinenleri
  seçimden çıkarma, bildirim; `onKeyDown` (Delete tuşu) ve `targetsOf` (sağ
  tık hedefleri). `list.selected`: seçim listede tutulur
  (`bind:selected={list.selected}`). Simple CRUD tek silme komutu
  (`deleteRecords`) kullanıyor; `deleteRecord` kaldırıldı. Sayfada `columns`,
  `footers`, `onLoad` DataTable özelliklerinde.
- DataTable: `dt.createCellEdit({ list, table, save, onError })` hücre
  düzenlemeyi sayfadan alır: doğrulama (`validateCell`), anında gösterme
  (`list.updatesWith`), kaydetme, hata ve geçersiz yapıştırma bildirimi.
  Sayfada `{...cellEdit}` ile DataTable'a yayılır. Simple CRUD tek komut
  (`updateCells`) kullanıyor; `updateCell` kaldırıldı.
- FilterBar: aralık filtreleri `inputs/` bileşenleriyle (`Number`, `Date`,
  `Datetime`); native input kalmadı. Tarih-saat filtresi saat alıyor
  (`'YYYY-MM-DDTHH:mm'`, uygulama saat diliminde, bitiş dakikası dahil).
- `input.Number`: `nullable` (boş alan `null`; varsayılan 0). Tip buna bağlı:
  verilmezse değer `number`.
- Saat dilimi: `config.timezone` (uygulama saat dilimi, varsayılan
  `Europe/Istanbul`) ve saf `utils/timezone.ts` (duvar saati ↔ UTC, yaz saati
  geçişleri, gün aralığı). Tarih-saat alanları gerçek an olarak tutulur (UTC);
  form, tablo gösterimi, hücre düzenleme ve filtre bu saat dilimini kullanır,
  tarayıcınınkini değil. Başka bölgede kurulum yalnızca bu ayarı değiştirir.
- DataTable: `datetime` filtre türü (gün sınırları uygulama saat diliminde);
  `type: 'datetime'` kolonda `filter: true` artık bunu seçer. Simple CRUD
  tablosuna `datetime_optional` kolonu (sıralama, filtre, düzenleme).
- Testler: `timezone.spec.ts` (saf), `datetime.spec.ts` (tarayıcı New York'ta,
  sonuçlar İstanbul'a göre), `relation-value.spec.ts`.
- Testler: `form-inputs.spec.ts` (tüm form alanları: erişilebilir adlar,
  doğrulama, kaydet → güncelleme formunda geri okuma, sıfırla, değişiklik
  takibi, dosya sil/geri al, Select klavye/Esc, Bool, kaydedilmemiş değişiklik
  sorusu, Relation seçici, Türkçe ondalık ayracı) ve `file-input.spec.ts`
  (tür/boyut/adet kısıtları, tekli değiştirme, dışarıdan value, hata süresi).
- FilterBar: evet/hayır ve seçim filtreleri native `<select>` yerine
  `input.Select` kullanıyor (filtre panelinin içinde iç içe popover; seçim,
  Esc, dışarı tıklama e2e testiyle doğrulandı). `input.Select` `aria-label`
  alıyor.
- `input.Select`: liste kapalıyken Esc'yi tüketmiyor; üstteki popover ya da
  drawer Esc ile kapanabiliyor (önceden yutuluyordu).
- Şablonlar: `Page.Header.Table` (`Page.Header` içinde; children solda,
  `actions` snippet'i sağa yaslı), `Head` `title`/`description` alıyor,
  `formInput.ButtonGroup` ve `dt.RecordView` (kaydın alanları anahtar–değer).
  Simple CRUD sayfasında native HTML öğesi kalmadı.
- `defineTable`: `defaultSort` derleme zamanında denetleniyor. Tanımda olmayan
  ya da `sortable: true` olmayan alan ve tekrar eden alan editörde okunur bir
  mesajla hata veriyor:
  `"Geçersiz defaultSort: 'nam' tanımda yok ya da sortable: true değil"`.
  `editable: (row) => …` fonksiyonu olsa da çalışır.
  Çalışma zamanı denetimi de sürüyor. Tip testleri eklendi.
- DataTable: `defineTable` (`utils/table.ts`, saf). Kolonlar ve kolon başına
  izinler (`sortable`, `filter`, `edit` opt-in; satır kuralı `editable(row)`)
  tek tanımda; liste şeması (yalnızca sayfa, sayfa boyutu ≤ 1000, doğrulanmış
  sıralama, filtre), hücre düzenleme şemaları, `canEdit` ve filtreler buradan
  türer. Sayfa `columnsFor<Item>()` ile kolonları alır: tanımdaki alanlar
  `Item`'da yoksa derleme hatası; `override` sunumu ezer ve `editable`'ı
  daraltır, `prepend`/`append` istemci kolonu ekler, `order` sıralar.
  Filtre alanları etiket taşıyabilir (`FilterBar` tanımdaki etiketi kullanır).
- DataTable: filtreler. `defineFilters` (`utils/filter.ts`, saf) tek tanımdan
  doğrulama şeması, güvenli PocketBase filtresi (`toPb`, yer tutuculu) ve
  arayüz alanlarını üretir; türler: `text`, `number`, `date`, `bool`,
  `select`. `dt.FilterBar`: metin filtreleri satır içinde, diğerleri
  "Filtreler" panelinde (uygulanan filtre sayısıyla), Ara ve Temizle. Simple
  CRUD sayfası buna geçti; liste şemasındaki kullanılmayan serbest `filter`
  alanı kaldırıldı. e2e testi eklendi (`filter.spec.ts`).
- DataTable: sağ tık menüsü tabloda. `contextMenu(row)` snippet'i ve
  `dt.MenuItem` (`label`, `onclick`, `danger`, `disabled`). Konum (ekrana
  sığdırma), popover, ↑ ↓ Home End gezinme, Esc/dışarı tıklama/kaydırma ile
  kapanma ve odağın tabloya dönmesi tabloda. ContextMenu tuşu ya da Shift+F10
  aktif hücrede açar. Simple CRUD sayfasından ~50 satır menü kodu ve CSS kalktı.
- `/app/data-table`: DataTable'ın en temel hali; başlık, veri ve footer
  snippet'leri açıkça yazılmış (veri: Simple CRUD remote fonksiyonları).
- DataTable: hücre gezinmesi (1. aşama). Aktif hücre; ok tuşları, Tab /
  Shift+Tab (satır sonunda alt satıra), Home/End, Ctrl+Home/End, PageUp/PageDown,
  Enter. Odak grid'de kalır (`aria-activedescendant`); aktif satır kaydırılınca
  da DOM'da tutulur. Başlık/footer/sabit kolonlar için `scroll-padding` ile
  `scrollIntoView`. Yeni olaylar: `onRowActivate` (çift tıklama/Enter),
  `onCellClick`, `onCellDblClick`, `onActiveCellChange`. Tazelemede aktif hücre
  aynı kayıtta kalır, yeni sayfada ilk satıra geçer.
- DataTable: satır seçimi (2. aşama). `selection="single" | "multiple"`,
  `bind:selected` (satır id'leri; sayfalar arası korunur), `onSelectionChange`.
  Seçim kolonu `{ field: '_select', type: 'select' }`; başlıkta sayfayı seçen
  üç durumlu onay kutusu. Fare: seçim kolonunda tıklama/Shift+tıklama (aralık),
  Ctrl/⌘+tıklama; single modda satıra tıklamak seçer. Klavye: Space,
  Shift+Space (aralık), Ctrl/⌘+A, Esc. Alt barda "N seçili · Seçimi temizle".
- DataTable: hücre içindeki işlem butonları Tab sırasından çıkarıldı
  (`tabindex=-1`); klavyeyle grid üzerinden gezinilir.
  Odak hücredeki bir butondayken (örn. drawer kapanınca) Tab / Esc / oklar
  odağı aktif hücreye döndürür; silinen satırla birlikte kaybolan odak grid'e
  geri verilir (`MutationObserver`; async modda DOM güncellemesi ertelendiği
  için `tick()` güvenilir değil). Seçim kolonu `selection` kapalıyken gizlenir.
- DataTable: hücre aralığı seçimi (3. aşama). Shift + oklar / Home / End /
  PageUp / PageDown / Ctrl+Home / Ctrl+End, Shift + tıklama ve fareyle
  sürükleme (veri alanının kenarında otomatik kaydırma). Esc önce aralığı,
  sonra satır seçimini temizler. Ctrl/⌘+C aralığı (yoksa aktif hücreyi)
  sekmeyle ayrılmış metin olarak kopyalar (Excel'e yapıştırılabilir; seçim ve
  işlem kolonları atlanır). Aralık rengi `--dt-range`; hücrede `aria-selected`.
- DataTable: hücre düzenleme (4. aşama). Kolonda `editable: true`, tabloda
  `onCellEdit`. Başlatma: yazmaya başlamak, F2 / Enter, Backspace (boş), çift
  tıklama. Bitirme: Enter / Shift+Enter (alt/üst), Tab / Shift+Tab, ↑ ↓
  (metin/sayı), dışarı tıklama; Esc iptal. Düzenleyiciler: metin, sayı (dile göre
  ondalık), tarih, tarih-saat, `options` ile liste; bool düzenleyicisiz anında
  değişir. `validateCell` (forms'taki preflight gibi) mesaj döndürürse
  kaydedilmez; düzenleyici açık kalır, mesaj hücrenin altında (popover + CSS
  anchor positioning) görünür. Optimistik görünüm SvelteKit `withOverride` ile:
  `ListState.updatesWith(fn)` istek sürerken listeyi değiştirilmiş gösterir,
  hata olursa geri alınır; istek sürerken hücre "kaydediliyor" (soluk, italik).
  `editable` satır bazında fonksiyon olabilir (`(row) => boolean`); kendi
  `dataRow` snippet'inde `<DataCell editable={…}>` kolondakini o hücre için
  geçersiz kılar.
- DataTable: Ctrl/⌘+V ile yapıştırma (tarayıcının `paste` olayı, pano izni
  gerekmez). Sekmeyle ayrılmış blok (Excel/Sheets, Excel'in tırnaklı hücreleri
  dahil) aktif hücreden ya da aralığın sol üstünden yazılır; tek değer +
  aralık → aralık doldurulur. Düzenlenemeyen hücreler atlanır, geçersiz
  değerler kaydedilmez ve sayısı bildirilir; yapıştırılan alan seçili kalır.
  Toplu kayıt için `onCellsEdit` (verilmezse hücre başına `onCellEdit`).
  Tazelemede aktif kayıt yerinde kaldıysa hücre aralığı korunur.
- DataTable: `onCopy({ rows, cols })` panoya yazıldıktan sonra çağrılır;
  Simple CRUD "N hücre panoya kopyalandı." toast'ı gösterir.
- Simple CRUD: `updateCells` komutu (`cellsEditSchema`, en fazla 1000 hücre;
  kayıt bazında birleştirilip her kayıt tek istekle güncellenir).
- Simple CRUD: `updateCell` komutu ve `cellEditSchema` (alan bazında doğrulama;
  istemcide `validateCell`, sunucuda komut şeması); metin, sayı, liste, tarih
  ve bool kolonları tabloda düzenlenebilir.
- DataTable olayları: `onLoad({ items, …, reason: 'query' | 'refresh' })`,
  `onError(error)`, `onKeyDown(e, { cell, range, selected })` (yerleşik
  davranıştan önce; `preventDefault` ile ezer), `onContextMenu(cellEvent)`
  (tarayıcı menüsü açılmaz, aralık korunur), `bind:range` / `onRangeChange`
  ve `rowClass(row)`. Alt barda aralık özeti (hücre · toplam · ortalama; bar
  yüksekliğini değiştirmez). `helpers.copy()` ve `helpers.focus()`.
- Simple CRUD: Delete ile seçili satırları ya da aktif satırı silme
  (`deleteRecords` toplu komutu), sağ tık menüsü (Güncelle, Kopyala, Sil),
  boş sorgu sonucunda bilgi toast'ı, sorgu hatasında toast,
  `bool_optional` işaretli satırlar kalın.
- DataTable: çoklu hücre seçimi (Excel gibi). Ctrl/⌘ + tıklama ya da sürükleme
  seçime yeni alan ekler; Shift son alanı genişletir; seçili hücreye Ctrl+tıklama
  yalnızca aktif yapar. Özet tüm alanları (örtüşenler bir kez) sayar. Ctrl+C:
  aynı kolonlardaki alanlar alt alta, aynı satırlardakiler yan yana birleşir;
  değilse yalnızca son alan kopyalanır (`onCopy` `partial: true`). Ctrl+V: tek
  değer tüm alanlara dolar, blok son alana yazılır. `RangeInfo` artık
  `ranges: CellRange[]`; `KeyContext.range` → `ranges`.
- DataTable: veri hücresinde Ctrl+tıklama artık satır seçimini değiştirmez
  (satır seçimi: seçim kolonu, Space / Shift+Space / Ctrl+A, single modda tıklama).
- DataTable: `onVisibleRowsChange({ first, last, total })`: ekranda görünen
  veri satırları (overscan'siz; sticky başlık/footer altındakiler sayılmaz),
  yalnızca aralık değişince çağrılır. Simple CRUD durum çubuğunda
  "Görünen satırlar: 1–12 / 30" örneği.
- DataTable footer kısayolları: `sum(n)`, `avg(n)`, `min(n)`, `max(n)`,
  `count()` — kolonun yüklü satırlarından (bu sayfa) hesaplanır; n verilirse tam
  n basamak, verilmezse en fazla 2 (uygulamanın diline göre). Boş/sayı olmayan
  değerler atlanır. Fonksiyon da verilebilir: `(items) => değer`. Diğer
  değerler metin. Hesaplanan hücrede "Bu sayfadaki N kayıttan hesaplandı"
  açıklaması; geliştirmede kısayola benzeyip uymayan değer için konsol uyarısı.
  Simple CRUD footer'ında toplam, ortalama, en büyük, sayım ve fonksiyon örneği.
- DataTable: çoklu sıralama. Başlıkta Ctrl/⌘ + tıklama (ya da Ctrl+Enter/Space)
  diğer kolonların sıralamasını korur: yoksa sona ekler (artan) → azalan →
  çıkarır; düz tıklama yalnızca o kolon. Sıralama metni PocketBase biçiminde
  (`-number_optional,text_required`), sunucuda değişiklik gerekmez. Birden çok
  kolonda okun yanında öncelik numarası; `aria-sort` birincil kolonda, diğerleri
  ekran okuyucu metniyle. `dt.parseSort/formatSort/nextSort/isValidSort`.
- Simple CRUD: `sort` yalnızca izin verilen alanlarla (`SORTABLE_FIELDS`,
  `isValidSort`): formda olmayan iç alana göre sıralayarak bilgi sızdırılamaz.
  Liste elle yazılmaz; `createFormSchema` alanları + `id`, `created`,
  `updated`'tan türetilir.
- Dokümantasyon: `docs/d01_datatable_2026-11-22.md` (DataTable: özellikler,
  kullanım örnekleri, kritik bilgiler, tarifler). Belge adları tarihli:
  `d00_core.md` → `d00_core_2026-10-27.md`; her belgenin başında tarih, sürüm,
  commit ve sonraki değişiklikler için `git` komutları. README belge tablosu
  güncellendi.
- Playwright uçtan uca testleri (`npm run test:e2e`, `tests/e2e`): giriş,
  DataTable hücre gezinmesi, seçim, drawer sonrası ve silme sonrası odak.
  Silme testi kendi `seed-e2e-…` kayıtlarını oluşturup siler.
- DataTable: `dt.createList()` (`ListState`) ile filtre, sayfalama, sıralama
  ve sorgu tek yerden yönetiliyor; `autoLoad: false` ile ilk yüklemede istek
  atılmıyor. Tablo `list={list}` ile bağlanıyor.
- DataTable: kolon `type` alanı (`text`, `number`, `bool`, `date`,
  `datetime`, `list`, `json`, `actions`) ve tipe göre değer gösteren
  `dt.Value` bileşeni. Tip verilmezse değerden tahmin ediliyor.
- DataTable: varsayılan başlık/hücre/alt satırlar ve `actions` snippet'i;
  sayfada satır snippet'i yazmak gerekmiyor.
- DataTable: alt barda kayıt aralığı, ayrı "sayfa başına" seçici ve tablo
  ayarları popup'ı (kenarlık: yok/yatay/dikey/ikisi, sabit kolonlar,
  varsayılana dön). `borders` prop'u eklendi.
- DataTable: `--dt-*` tema değişkenleri; açık/koyu temaya uyumlu renkler.
- Lucide sıralama ikonları (`sort_none`, `sort_asc`, `sort_desc`).
- Form: `<button type="reset">` ile formu sıfırlama (create: boşaltır,
  update: veritabanı değerine döner). Başarılı gönderimden sonra form
  "değişiklik yok" durumuna dönüyor.
- `createHashDrawer()`: URL hash'ine bağlı drawer durumu ve kaydedilmemiş
  değişiklik onayı.
- Toaster: `success()` ve `error()` kısayolları.
- Confirm: `title` ve `danger` seçenekleri, yeni tasarım.
- Ayarlar › Sistem › Uygulama sayfası: `sys_settings` koleksiyonunda
  `application_name` için tek sayfa form örneği (koleksiyon migration'ları
  ve tipleri dahil).
- Simple CRUD: "view" drawer'ı kaydı salt okunur gösteriyor.
- GEÇİCİ: Simple CRUD sayfasında 10.000 test kaydı ekleme/silme butonları
  (`seedRecords`, `deleteSeedRecords`).

### Değişti

- Veri Tablosu demolarındaki belge düğmesi ortak bağlantılara taşındı
  (`DemoPage` `doc` prop'u kalktı); çeviri anahtarı `dt_demo_doc` →
  `page_doc`, yeni `page_code`.

- Public uygulamanın adresi `slc.web.tr` oldu (`.env.production` `ORIGIN`);
  `sveltekitpocketbase.tr` Cloudflare'de 301 ile yol ve sorgu korunarak
  `slc.web.tr`'ye yönlendiriliyor.
- `.update/` klasörü public depodan kaldırıldı (`.gitignore` satırı da): özel depo
  güncelleme aracı artık yalnızca özel depoda, orada normal izleniyor.
- Yerel geliştirme portları artık `.env.development`'tan okunuyor; aynı
  makinede iki proje (ör. özel depo) aynı anda çalışabiliyor. `npm run dev`
  `PORT`'ta açılıyor (`strictPort`: port doluysa başka porta kaymaz).
  `npm run pb` `PB_PORT`'ta açılıyor; `PB_DEV_SUFFIX` compose proje adını ve
  konteyner adını ayırıyor (boşsa ad `pocketbase`, konteyner
  `c_pocketbase_slc`, önceki gibi). e2e testleri ve kullanıcı menüsündeki
  PocketBase bağlantısı (`PUBLIC_PB_DEV_URL`) da aynı değerleri kullanıyor.
  Varsayılanlar değişmedi (5173, 8099).
- Sayfa toast'ları varsayılan olarak altta ortada (`bottom-center`; önceden
  sol altta). Uygulama toast'u sağ üstte kalır.
- DataTable `helpers.focus()`: aktif hücre yoksa görünen ilk satırın ilk
  hücresini seçer (düğmeden odaklanınca ilk yön tuşunu beklemeden).
- Yeni bildirim toast'unda "Aç" toast'u kapatır.
- Karşılama ekranı "Canlı bildirimler": PocketBase SSE ve SvelteKit
  `query.live` birlikteliği anlatılıyor.
- Başlangıç verisi: demo kullanıcının yalnızca demo rolü var (user rolü
  kaldırıldı).

- Grapes modülü kaldırıldı; Basit CRUD Veri Tablosu → CRUD altına taşındı
  (`/app/data-table/crud/simple`, kaynak `data_table.crud.simple`, `persist`
  `data-table-crud-simple`). Veri Tablosu girişi artık bölüm dizini (eski
  tablo içeriği Snippet'ler demosunda).
- DataTable varsayılan kolon genişlikleri sabit px (`text` 160px, `number`
  120px …; önceden `minmax`). Basit CRUD tanımı genişlik vermez,
  varsayılanları kullanır. Esnek genişlik (`minmax(…,1fr)`) ayrı demo sayfasında.
- Migration'lar ilk kurulum için toplandı: güncel şemanın snapshot'ı
  (`1757071360_initial_snapshot.js`), `1757107393_initial_settings.js`
  (`sys_settings` kaydı, Batch API açık), `1757107394_initial_acl.js` (menü,
  işlemler, izinler); `1795740001`–`1795740011` silindi. **Mevcut kurulumlarda
  `pb_data` silinip yeniden kurulmalı** (yeni `_initial_` dosyaları eski
  veritabanında yeniden çalışır).

- Güvenlik (denetim 2026-12-03, Aşama 1; yol haritası `docs/yapilacaklar.md`):
  - Bildirim uçları (`notificationsBG` ve tüm komutlar) sunucuda
    `app.notifications` iznini denetler; izinsiz çağrı 403. Oturumsuz
    çağrılabilen `closeNotificationsBG`'nin bekleyen kapatmaları en fazla
    1000 (dolunca en eskisi düşer). Test `notifications-acl.spec.ts`.
  - Bakım modu remote uçlarında da geçerli: `requirePermission` bakımda,
    ayarları güncelleyemeyen kullanıcıya 503 (`error_maintenance`) döner;
    önceden yalnızca sayfa yüklemesi engelleniyordu (`isUnderMaintenance`,
    `server/acl.ts`). Test `app-settings.spec.ts`.
  - `throwError`: genel hatanın iç mesajı istemciye gitmez (loglanır);
    yalnızca `error_*` çeviri anahtarları geçer, diğerleri `error_unexpected`.
  - Giriş: hatalı e-posta/şifre 500 yerine 400
    (`error_user_or_password_incorrect`); bağlantı hataları kendi mesajıyla
    gösterilir. Test `login.spec.ts`.
  - Docker uygulama imajı root yerine `node` kullanıcısıyla çalışır.
- Denetim Aşama 2: `npm run lint` yeniden hatasız. ESLint PocketBase JS
  dosyalarında çöküyordu (`svelte/no-inner-declarations`, ES5 script); bu
  dosyalarda kapalı, `no-redeclare` tarayıcı globallerine bakmaz (JSVM'de
  `window.find` yok). Prettier 13 dosyada uygulandı; otomatik üretilen
  `pocketbase-types.ts` `.prettierignore`'da. `selection.svelte.ts`: tekrar
  eden id'ler `idSet` ile ayıklanır (`svelte/prefer-svelte-reactivity`).
- ESLint `@typescript-eslint/no-unused-vars` açık (hata): bilerek
  kullanılmayanlar `_` ile başlar, `...rest` için ayrıştırılanlar sayılmaz;
  PocketBase dosyalarında fonksiyon argümanlarına bakılmaz. Kullanılmayan
  `t` importları (`nav-tree`, `HeaderTitle`), `ActionButton.iconSize`,
  `Select`'te `inform` ve `Relation`'da `name` ayrıştırması kaldırıldı.
  `eslint-plugin-neverthrow` kaldırıldı (kuruluydu ama etkin değildi; eski
  `eslint-utils`/`tsutils` bağımlılıkları); `neverthrow` kütüphanesi kalır.
- Denetim Aşama 3:
  - Oturum çerezi yalnızca oturum değişince yazılır (giriş, çıkış, token
    yenileme, geçersiz çerezin silinmesi); oturumsuz isteklere ve herkese açık
    önbelleklenen yanıtlara (`/app-logo`) `set-cookie` eklenmez
    (`hooks.server.ts`). Test `login.spec.ts`.
  - Basit CRUD toplu silme ve hücre kaydetme PocketBase Batch API ile:
    50 kayda kadar tek transaction (biri başarısızsa hiçbiri uygulanmaz);
    önceden her kayıt ayrı paralel istekti. Ortak yardımcı
    `server/pb-batch.ts` (`sendInBatches`). Hata olunca tablo istemcide
    tazelenir (`createRowDelete`, `createCellEdit`: `list.refresh`); sunucunun
    hata öncesi `refreshAll()`'u hata yanıtıyla gelmiyordu. Okumalardaki
    `sleep(300)` demo amaçlı olduğu yorumla belirtildi. Test
    `datatable.spec.ts`.
  - Dil seçimi: `<html lang>` seçili dili gösterir (açılışta tarayıcıdaki
    tercih, dil değişince); localStorage erişimi try/catch ile korunur. Test
    `user-menu.spec.ts`.
- Dil ve tema tercihi çerezde (`slc_lang`, `slc_theme`; `app/preferences.ts`),
  `localStorage` yerine. Sunucu tercihi okur: tanıtım ve giriş sayfaları
  tercih edilen dilde ve temada çizilir (`<html lang>`, koyu temada
  `<html class="dark">` HTML ile gelir); tam sayfa yenilemede dil sıçraması
  yok, JS'siz de tercih geçerli. `system` teması `app.html`'deki betikle
  çözülür. Eski `localStorage` tercihleri taşınmaz (`slc:lang`, `slc:theme`
  elle silinebilir). Testler `slc_lang=tr` çereziyle başlar
  (`helpers/session.ts`). Test `ssr.spec.ts`.
- Varsayılan dil İngilizce: `sys_settings.default_language` `en` (migration
  `1795740011_default_language_en.js`; geri alınınca `tr`), kodda yedek
  değerler de `en` (`server/settings.ts`, `localization.svelte.ts`).
  Tarayıcıdaki dil tercihi yine önceliklidir. E2E testleri Türkçe arayüzle
  yazıldığı için test tarayıcıları `slc:lang = tr` ile başlar
  (`tests/e2e/helpers/session.ts` → `NO_SESSION`, `auth.setup.ts`).
- Menü ağacında iç içe grupların girinti çizgisi kesik (`dashed`).
- Tailwind sınıfları kanonik yazımda (`size-[18px]` → `size-4.5`,
  `break-words` → `wrap-break-word`, `w-[4.5rem]` → `w-18` vb., 12 yer).
- SSR yalnızca uygulamada (`(app)`) kapalı: tanıtım (`/`) ve giriş (`/login`)
  sayfaları sunucuda çizilir (ilk boyama, arama motorları). Bunun için:
  toaster'ın `visibilitychange` dinleyicisi `onMount`'ta (sunucuda `document`
  yok); giriş alanları `bind:value` ile (JS yüklenmeden yazılan bilgi
  hidrasyonda demo değerine dönmüyordu); hatalı e-posta/şifre `invalid()` ile
  formun içinde `role="alert"` uyarı (JS'siz gönderimde de hata sayfası değil
  form). Sunucu varsayılan dilde çizer, tarayıcıdaki tercih hidrasyonda
  uygulanır. Test `ssr.spec.ts`, `login.spec.ts`.
- `getSingleRelationSelectedList` kaldırıldı (kullanılmıyordu).
- Toast konumu: sayfa toaster'ları varsayılan olarak sol altta (masaüstünde
  menü ağacının boş alt kısmı); uygulama toaster'ı (bildirimler, kullanıcı
  menüsü, giriş) sağ üstte, üst çubuğun altında (yeni konum `top-right`).
  Önceden sağ alttaki toast form düğmelerini ("Güncelle") ve tablo
  ayarlarını, alt ortadaki sayfa toast'u tablo sayfalamasını örtüyordu.
  Test `toast.spec.ts`.
- Denetim Aşama 4 (temizlik):
  - Sürümün tek kaynağı `package.json` (`0.1.1` → `0.2.0-alpha.289`);
    `config.version` oradan okunur (istemci paketine yalnızca sürüm girer).
  - Ortak PocketBase yardımcıları `server/pb-helpers.ts` (`pb`, `read`,
    `sendInBatches`; `pb-batch.ts` buraya taşındı). ACL İzinler, Kaynaklar,
    İşlemler kendi kopyalarını (`read`, `pb`, `BATCH_SIZE`, `sendBatch`)
    bıraktı. Batch hatasında sunucunun hata öncesi tazelemesi kalktı (hata
    yanıtıyla gelmiyordu); İzinler matrisi hata olunca istemcide tazelenir.
  - Batch hatası çevrilir: `error_batch_failed` ("Toplu işlem
    tamamlanamadı…"), durum kodu başarısız alt istekten (404, 403…);
    önceden PocketBase'in "Batch transaction failed." metni görünüyordu.
  - `pb.ts`: sunucuda `LocalAuthStore` yerine `BaseAuthStore` (oturum
    istek başına bellekte; global localStorage olan ortamda istekler arasında
    paylaşılmaz); kullanılmayan `error()`, `init()` kaldırıldı.
  - Kaynak silmede derinlik hesabı döngüye karşı korumalı (bozuk üst
    zincirinde sonsuz özyineleme yerine durur).
  - Her istekte basılan debug `console.log`'lar kaldırıldı
    (`hooks.server.ts`, `(login)/+layout.server.ts`).
- Yetki ekranları Ayarlar altında kendi grubunda: **Ayarlar → Yetkiler** →
  Giriş, İzinler, Kaynaklar, İşlemler (adresler `/app/settings/acl/...`,
  anahtarlar `settings.acl.*`). Kaynaklar sayfasındaki işlem tablosu ayrı
  İşlemler sayfasına taşındı ("İşlem oluştur" orada). Eski "Yetkiler" sayfası
  "İzinler" adını aldı. Migration `1795740010_acl_group.js` kayıtları taşır;
  verilmiş izinler korunur, İşlemler'in izinleri Kaynaklar'dan kopyalanır.
- "Bildirimler: tümünü kaldır" ve "Yenile" özelliklerinin çevirileri (tr, en);
  yetki verisi testi artık özelliklerin çevirisini de denetler.
- Tablo: satır hover rengi nötr (`--fg` %5); önceden vurgu renginin %7'siydi
  ve aktif satırın (%11) tonuyla karışıyordu.
- Menü ağacında iç içe gruplar menü öğesi gibi çizilir (bağlantılarla aynı
  yükseklik ve hiza, ok solda); önceden modülün altındaki bölüm başlığıyla
  aynı görünüyor, hangi gruba ait oldukları seçilmiyordu. Alt öğelerin sol
  çizgisi grubun okunun hizasında.

- Dil seçimi kullanıcı menüsünden üst çubuğa taşındı: bulunulan dilin bayrağı
  (SVG, `Flag`; emoji bayraklar Windows'ta harf olarak görünür), adı bulunulan
  dil, ipucu geçilecek dil; `app.language` izniyle. Dil ipuçları bulunulan dilde:
  Türkçedeyken "İngilizceye geç", İngilizcedeyken "Switch to Turkish" (tanıtım
  ve giriş sayfasındaki dil düğmesinde de).

- Bildirim paneli telefonda zilin altında ortalanır (`bottom-center`; ekranı
  ortalar, önceden zilin solundaki dar alana sıkışıyordu); tablet ve
  masaüstünde zilin sağ kenarına hizalı (`bottom-end`). `Notifications`
  bileşenine `placement` özelliği. Çeviri anahtarı
  `user_menu_language` → `language_current`.

- Native `title` özellikleri kaldırıldı; ipuçlarının hepsi tooltip
  attachment'ıyla (tablo hücresi, başlık, footer, aralık özeti, sayfalama,
  tablo ayarları, bildirimler, yalnızca ikonlu `Button`, yetki matrisi).
  Görünen yazıyı tekrarlayan ipuçları (tablo ayarlarındaki kenarlık ve
  yoğunluk seçenekleri) kaldırıldı.

- Tablo hücresi ipucu tek kayıtla (`tooltipDelegate`): hücre başına attachment
  yok, yalnızca kesilmiş metinde görünür, kaydırınca kapanır. Hücre başına
  attachment 1000 satırda kaydırırken betik süresini ~%18 artırıyordu (satır
  geri dönüşümünde her hücrede yeniden kuruluyordu); şimdi ipucusuz tabloyla
  aynı.

- Sayfa kaydırması: `html` ve `body` artık `overflow: hidden` değil. Tanıtım ve
  giriş sayfaları belgeyle (window) kaydırılır; mobilde aşağı çekip yenileme,
  adres çubuğunun gizlenmesi ve geri/ileride kaydırma konumunun geri yüklenmesi
  çalışır. Uygulama kabuğu (`.slc-app-shell`, `h-dvh`) tam ekran kalır ve
  yalnızca orada belge kilitlenir (`html:has(.slc-app-shell)`).

- Tablo araç çubuğu: arama alanlarında büyüteç; "Filtreler" ikonlu kenarlıklı
  düğme (uygulanan filtre varsa marka renginde kenarlık ve sayı); "Ara" yumuşak
  marka tonunda (`.slc-btn-soft`), "Temizle" sade metin (`.slc-btn-ghost`);
  ayraçtan sonra "Yenile" ikon düğmesi (yüklenirken döner) ve artı ikonlu
  "Oluştur". Tüm öğeler h-9.
- Açık temada drawer zemini surface-100, girdiler beyaz (`--slc-input-bg`):
  koyu temadaki ayrışma açık temada da. Drawer telefonda köşesiz, tam ekran.
- Form alanı etiketi veriden ayrışır: 13px, surface-600 (veri 14px, surface-950).
- İlişki / dosya girdisi: koyu temada hover belirgin; kaldır düğmesinde odak
  halkası.
- Bildirim rozeti: koyu temada bir ton koyu kırmızı, kalın ve biraz büyük rakam
  (parlak kırmızı koyu zeminde ışıldayıp rakamı yutuyordu).
- Yeni ikonlar: filter, plus.

- Form alanı etiketleri çevrilir: etiket bir çeviri anahtarıysa çevrilir
  (`useFormField`), değilse olduğu gibi gösterilir. Basit CRUD formu tablo
  kolonlarıyla aynı anahtarları (`dt_<alan>`) kullanır; eksikler eklendi
  (ilişki, e-posta, uzun metin, URL, dosya). Testler Türkçe etiketlere geçti.
- Girdi zemini `--slc-input-bg`: koyu temada kart ile açılır yüzey arasında
  (önceden çok koyuydu).
- Drawer'ın görünen kenarı yuvarlak ve gölgeli (bildirim paneli gibi).
- İlişki ve dosya girdisi: "Kayıt seçiciyi aç" / "Dosya yükle" düğmesi kutunun
  altına yapışmıyor (çevresinde boşluk, hafif hover); liste satırları ve
  kaldır düğmesi sadeleşti.
- Bool: hap biçiminde anahtar (açıkken marka rengi, beyaz düğme), form alanında
  dikey ortalı.

- Girdiler (`inputs/common.ts`): açık zemin, kenarlık, üzerine gelince koyulaşan
  kenarlık, odakta marka renginde kenarlık ve halka; durum renkleri yalnızca
  kenarlık ve halkada. Form alanında (`Field`) etiket kutunun üstünde, kutu
  yalnızca girdiyi çevreler; ilişki ve dosya girdisinin kutu içi üst boşluğu
  kaldırıldı.
- Select açılır listesi: bildirim paneliyle aynı yüzey (kenarlık, gölge,
  yuvarlak köşe), seçili öğe marka tonunda ve ✓ ile, klavyeyle gelinen öğe iç
  halkayla; tetikleyicide dönen ok.
- Drawer: açılır yüzey rengi (koyu temada çerçeveden ayrışır, alanlar içinde
  gömük), solda kenarlık.
- Yüzeyler: çerçeve (üst çubuk, modül rayı, menü ağacı) surface-50; konum
  çubuğu, sayfa başlığı ve içerik aynı içerik yüzeyinde (surface-100).
- Menü gizle/göster düğmesi: açılır yüzey rengi ve gölge, üzerine gelince marka
  rengi (önceden sarı zemin).

- Bildirimler yeniden tasarlandı: panel (başlık + canlı bağlantı noktası,
  bölümlü filtre "Hepsi / Okunmamış / Okunmuş" sayılarıyla, okunmamışta marka
  renginde nokta, satırda okundu ✓ ve kaldır × ikon düğmeleri, boş durum,
  alt çubukta "Tümünü okundu yap", yeniden bağlan (artık dönen ok; önceden
  kalem) ve tümünü kaldır) ve detay penceresi (açılır yüzey rengi, okunur
  başlık ve içerik).
- Toast'lar: doygun renkli zemin yerine nötr kart; türün rengi soldaki şeritte
  ve ikonda, metin her türde okunur; eylem düğmesi kenarlıklı; hata toast'ı
  `role="alert"`, diğerleri `role="status"`.
- Menü: modül rayında ikon + kısa ad, bulunulan modül marka tonunda ve solda
  şeritle; ağaçta grup başlığı sağda dönen okla, sayfalar daha sıkı, bulunulan
  sayfa marka tonunda (`.slc-nav-current`, mobil menüde de aynı).
- Menüde arama: seçili satır hafif marka tonu ve sol şerit (önceden dolu
  turuncu zeminde yol metni okunmuyordu).
- Form alanları çerçeveli (`.slc-field`: kenarlık, odakta marka rengi halka);
  kart ya da drawer zemininde kaybolmuyor (Uygulama Ayarları). Form düğme
  çubuğu saydam.
- Veri tablosu kartı (`.slc-table-card`) zeminden ayrışır: açıkta belirgin
  kenarlık ve gölge, koyuda bir kat açık (iç renkler `--dt-*` ile).
- Yeni ikonlar: refresh, check, check_check, inbox.

- Yer tutucu başlık ve alt bilgiler ("Settings Page Header", "Toast Footer"…)
  kaldırıldı; geliştirme sayfaları başlığı menüden alır. `Page.Main.Panel`
  ortak `.slc-card` (koyu temada zeminden açık), `Page.Footer` kenarlıklı alt
  çubuk. Sekme başlıkları "… - SLC Web Uygulamaları" (çeviriden). Panodaki
  CRUD kartı gerçek tabloya (Basit CRUD) gider.

- Giriş sayfası yeniden tasarlandı: geniş ekranda solda marka paneli (öne çıkan
  üç bölüm, illüstrasyon, sürüm), sağda form kartı ("Giriş yap" başlığı, demo
  bilgisi notu, `autocomplete`, gönderilirken düğme kilitli), "Ana sayfaya dön"
  bağlantısı; sayfa kendi içinde kayar. Dil düğmesi ikon düğmesi oldu ve
  erişilebilir ad kazandı. Ortak düğme stilleri `.slc-btn-primary`,
  `.slc-btn-outline`.

- Tema renk paleti (tasarım Aşama 1): sRGB dışında kalan tonlar (Tailwind v4'ün
  P3 renkleri: quaternary, warning, success, info, error, tertiary) ton ve
  açıklık korunarak chroma'ları sRGB sınırına çekildi; geniş gamutlu (OLED) ve
  sRGB monitörlerde aynı görünür. Primary (amber) ton aralığı 100°→34°'ten
  80°→42°'ye daraltıldı (açık uç yeşilimsi sarı, koyu uç kırmızı değil; orta
  tonlar aynı). Koyu tema zeminleri aynalanmıyor: L %18, az mavi, katmanlar
  arasında belirgin adımlar (slate-950 OLED'de siyaha karışıyordu). Açılır
  pencereler (toggler) sistem renkleri yerine tema renklerini kullanıyor; koyu
  temada zeminden bir kat açık. `theme-color` temaya göre. (4b: liste, arama kuralları,
  klavye, pencere ve tema, Vite DevTools Ctrl+K notu), erişilebilirlik; yol
  haritası 4b tamam.
- Belgeler: `d02_layout` konum çubuğu bölümü (4a), şema ve erişilebilirlik;
  yol haritası 4a tamam, 4b sırada, 4c ertelendi. Yapılacaklar: 4c planı, yük
  altında ara sıra kırılan form testi.
- Belgeler: `d02_layout` yetki uygulaması bölümüne kural (komutların tazelediği
  sorgular için `$derived(await …)` yazılmaz); yapılacaklardan "eski değer"
  maddesi çıkarıldı.
- Metin şeması (`base.ts` → `text`) `/` karakterini kabul eder; Kaynaklar'da
  adres yeniden `input.Text` ile (biçim kuralı sunucuda: `acl_href_format`).
- `dt.createCellEdit` sayfalamasız (dizi) sorgularla da çalışır. Kaynaklar
  ekranının tabloları dizi döndürür: sayfa boyutu kutusu ve sayfalama yok.
- Simple CRUD sayfasından açıklama yorumları kaldırıldı.
- Testler: yetki matrisinde hücre düzenleme yardımcısı (`setCell`) hücre aktif
  olana kadar tıklar, düzenleyiciyi hedef hücrede arar, kayıt isteği gidene
  kadar yineler. Yapılacaklar: tam suite'te yetki matrisinde eski değerin kalması.
- Belgeler: DataTable (`$state.raw`, dizi sonuçla `createCellEdit`), yerleşim
  (glob notu, adres doğrulaması, sayfalamasız tablolar), çekirdek (metin
  şemasının karakterleri).
- Belgeler: `d02_layout` kaynak ve işlem düzenleme bölümü (3e: ekran,
  kurallar tablosu, gerçek sayfa denetimi, testler); "yeni sayfa ekleme"
  adımları ekranlara göre; yol haritası 3e tamam, sırada Aşama 4.
- Belgeler: `d02_layout` yetki ekranı bölümü DataTable ve Select'e göre
  (düzenleme, kopyala-yapıştır, sıralı kayıt, batch API notu, testler);
  yapılacaklar listesinden "yetki ekranında DataTable ve Select" çıkarıldı.
- Yetki ekranı bizim bileşenlerimizle: özne seçimi `inputs/Select`, matris
  `DataTable` (kolonlar işlemlerden çalışma anında; hücrede açılır liste;
  Ctrl+C / Ctrl+V ile toplu izin, tek istek; geçersiz değer ve rol/Herkes'e
  engel `validateCell` ile reddedilir; optimistik ve sıralı kayıt; tablo
  ayarları açık, genişlikler sıfırlanabilir). Remote: `getPermissionSubjects`,
  `getPermissionMatrix` (etkin izinler sunucuda), `setPermissions` (PocketBase
  batch API). `getPermissionData` ve `setPermission` kaldırıldı.
- Belgeler: `d02_layout` yetki ekranı bölümü (3d), `sys_users` okuma kuralı,
  `acl-admin.spec.ts`; yol haritası 3d tamam, 3e sırada. Yeni
  `docs/yapilacaklar.md`: ertelenen işler (bildirimlerin sunucu kontrolü,
  yetki ekranında DataTable/Select, form, DataTable, veri).
- Belgeler: `d02_layout` menü verisi (veritabanından), yeni sayfa ekleme
  adımları (kaynak, izin, `menu.<key>`, `requirePermission`), yetkinin
  uygulanması bölümü (3c), testler; yol haritası 3c tamam, 3d sırada.
  `d00_core`: remote fonksiyonlarda `requirePermission`.
- Menü `menu.ts`'teki sabit listeden değil veritabanından (`acl_resources`)
  çizilir; `MENU` / `MENU_RECORDS` kaldırıldı. Menü çeviri anahtarları
  `menu_*` → `menu.<kaynak anahtarı>`.
- Layout: modüllerin dört `+layout.svelte` dosyası ve `layouts/page/`
  kaldırıldı; tek iskelet `app-layout` (üst çubuk · ray · ağaç · içerik). Alt
  menüsü olmayan modülde ağaç yok. Sayfada tek `<main>` (`Page.Main` artık
  `<div>`); ray ve ağaç adlandırılmış `<nav>`, üst çubuk `<nav>` değil.
  "Paneli Gizle" (odak modu) menü ağacının tercihine dokunmuyor; "Menüyü
  Gizle" modül değişince sıfırlanmıyor. Menü başlıkları çevriliyor.
- DataTable: hücreye tıklamak satırı seçmiyor (`single` modda da); satır
  seçimi yalnızca seçim kolonu ve klavyeyle (Space, Shift+Space, Ctrl+A).
- Belgeler: yetki bölümüne çekirdek fonksiyonlar tablosu, sıkı koruma testi;
  yol haritasında 3b tamam, 3c sırada; başlık alpha.221 / `d128ebd`.
- Belgeler: yerleşim belgesine "Yetki sistemi" bölümü (koleksiyonlar, etkin
  izin kuralı, başlangıç verisi, `label` / `search_label` ve Türkçe arama);
  yol haritası 3a–3e; başlık alpha.219 / `f902e5e`.
- Belgeler: yerleşim belgesi alpha.217 / `fba2ea8`: ekran boyutları, mobil
  drawer, tablet paneli, kalıcı tercihler, bölücünün klavye kullanımı;
  Aşama 2 tamam.
- Belgeler: yeni `d02_layout_2026-11-27.md` (iskelet, menü verisi, aktif yol,
  `NavTree`, gizleme, yeni sayfa/modül ekleme, erişilebilirlik, yol haritası);
  çekirdek belgeden bağlantı.
- Belgeler: DataTable belgesi alpha.213 / `e15b67d`; çekirdek belgede
  güncelleme notu alpha.213 ve gönderim akışı testleri (`form-inputs.spec.ts`,
  `settings.spec.ts`).
- Belgeler: çekirdek belgeye kural: `formInput.Form` kullanan sunucu `form`
  fonksiyonları başarıda bir değer döndürmeli (`form.result` → `markClean`);
  kalıcı çözüm (`onsave`, enhance Form'da) ertelendi, `Form.svelte`'de not.
  Tarih kuralı güncellendi: `Datetime` uygulama saat diliminde girilir ve
  gösterilir (`config.timezone`), `Date` UTC gece yarısı takvim günüdür.
- Belgeler: DataTable belgesi alpha.209 / `ccb587b`; kırıcı değişiklikler
  listesine `bind:range` ve `bind:selected`; "`bind:` yok, başlangıç prop'u +
  helper + callback" ilkesi.
- DataTable (kırıcı): `bind:selected` kaldırıldı; seçimin sahibi tablo.
  `selected` yalnızca başlangıç seçimi; değişiklik `table.helpers`
  (`getSelected`, `setSelected`, `deselect`, `clearSelection`), izleme
  `onSelectionChange`. `list.selected` kaldırıldı. `createRowDelete` seçimi
  tablodan okur: `createRowDelete({ list, table: () => table, … })`.
- DataTable (kırıcı): `bind:range` kaldırıldı; hücre aralığı özeti yalnızca
  `onRangeChange(info)` ile okunur. Türetilmiş değer artık effect içinde prop'a
  kopyalanmıyor (Svelte: "When not to use `$effect`"). Projede kullanan sayfa
  yoktu.
- Belgeler: DataTable belgesi alpha.206 / `2fa46c9`; aktif hücre ve satırın
  nasıl güncellendiği (`cursor.activeRow`, `data-active-row`), `onRowClick`
  satırı seçmez.
- Belgeler: CHANGELOG'daki satıra bölünmüş kod parçası tek satıra alındı
  (Prettier uyarısı).
- Form Number: geçersiz ya da yarım metin (`123.`, `-`, `1-2`) yazarken hata
  göstermiyor; hata alandan çıkınca ya da gönderimde görünür, metin düzelince
  hemen kalkar. Gönderimde koruma aynı (`NaN` → "geçerli bir sayı girin").
- Belgeler: çekirdek belgede gönderim akışı `createFormSave` ile; Number
  geçersiz metin davranışı.
- Number: nokta → yerel ondalık ayracı çevirme (`autoChangeDecimalSeparator`)
  tutarsız çalıştığı için kaldırıldı; ayracı tarayıcı yönetir.
- Belgeler: DataTable belgesine `createRowDelete` bölümü ve `list.selected`;
  örnekler yeni kullanıma göre; başlık alpha.202 / `78d08a8`. Çekirdek
  belgede `command` örneği `deleteRecords({ ids })`.

- Uygulama sürümü `v0.2.0-alpha.193` oldu.
- Belgeler: DataTable belgesi `docs/d01_datatable_2026-11-26.md` oldu (tarih,
  sürüm, commit; örnek sayfalar, test listesi, `defineTable` yönlendirmesi,
  `sortable` varsayılanı, sınırlar). `d00_core` belgesine güncelleme notu ve
  güvenlik kuralları (istemci parametreleri yayılmaz, `pb.filter` yer
  tutucuları, ilişki koleksiyonu izin listesi) eklendi; README bağlantısı.
- Simple CRUD varsayılan sıralaması `-number_optional,text_required` (önce
  sayı azalan, sonra metin artan); kullanılmayan `relationListParamsSchema`
  kaldırıldı. Sıralama testleri varsayılan sıralamadan bağımsız hâle getirildi
  (kolon, düz tıklamayla tek başına istenen yöne getirilir).
- Belge: "Tablo tanımı (`defineTable`)" bölümü; Filtreler, Hücre düzenleme ve
  Sıralama bölümleri tanıma bağlandı. Testler: `table.typetest.ts` (derleme
  zamanı güvenceleri, `npm run check`) ve `table-def.spec.ts` (eklenen kolon
  sıralanmaz, override ile gizlenen kolon menüden açılır).
- `/app/data-table`: kolonlar `TABLE.columnsFor<Item>()` ile; seçim kolonları
  `override` ile gizli (aynı 7 kolon görünür, etiketler çevrili).
- Simple CRUD: kolonlar, sıralama, filtre ve hücre düzenleme izinleri
  `page.shared.ts`'teki tek `TABLE` tanımından (`SORTABLE_FIELDS`, `FILTERS`,
  elle yazılmış `listParamsSchema` / `cellEditSchema` kalktı). Sıralanabilir
  alanlar artık yalnızca `sortable: true` işaretli kolonlar. Sayfa kolonları
  `TABLE.columnsFor<Item>()` ile alıyor; FilterBar etiketleri tanımdan.
  Kolon etiketleri çevrildi (`dt_number_optional`, `dt_bool_optional` …).
- DataTable klasörü düzenlendi: temel bileşenler kökte; durum sınıfları
  `state/`, saf yardımcılar `utils/` (`sort`, `footer`, `format`), düzenleyici
  `parts/CellInput.svelte`. Sunucudan `sort.js` artık
  `#lib/components/ui/datatable/utils/sort.js` yolundan alınır.
- DataTable: `list` zorunlu ve tek veri kaynağı. Eski `query`, `sort`, `onSort`,
  `onPagination` prop'ları ve tek kayıt döndüren sorgu desteği kaldırıldı;
  sıralama `list.setSort`, sayfalama `list.paginate` ile yapılıyor.
- `tooltip` attachment: eleman başına 4 dinleyici yerine belge düzeyinde tek
  dinleyici seti (olay delegasyonu, `WeakMap` kaydı). API aynı. 30 satırlık
  tablo sayfasında dinleyici sayısı 427 → 124.
- DataTable: Intl biçimlendiricileri önbellekte (`format.ts`: `numberFormat`,
  `dateFormat`); `toLocaleString` ve `new Intl.…` her hücrede yeni
  biçimlendirici kuruyordu. Kaydırma adımı başına script %10–17 azaldı.
- DataTable: `DataCell` artık ek HTML attribute'u (spread) almıyor; yalnızca
  `dr`, `dc`, `class`, `editable`, `children`. Spread her güncellemede hücrenin
  tüm attribute'larını yeniden kurduruyordu (script %4–14, bellek ayırma %15
  daha az).
- DataTable: sanal kaydırmada değişmeyen satırlar önceki nesnelerini koruyor;
  yalnızca yuvaya giren satır güncelleniyor (önceden her adımda penceredeki tüm
  satırların hücreleri yeniden hesaplanıyordu). Kaydırma adımı başına script
  süresi ~10,6 → ~2,6 ms (dev ölçümü).
- DataTable: sanal kaydırmada satırlar yeniden kullanılıyor. Satırlar kayıt
  id'si yerine pencere içindeki yuvayla anahtarlanıyor ve pencere hep aynı boyda.
  Kaydırırken satır bileşenleri ve DOM düğümleri yeniden oluşturulmuyor, yalnızca
  gösterdikleri kayıt değişiyor. 1000 satırı baştan sona kaydırmak eskiden
  yaklaşık 35 bin düğüm oluşturuyordu, şimdi hiç oluşturmuyor (bellek
  dalgalanması ve GC yükü düştü). Aktif satır pencereden çıkınca kendi yuvasında
  sabitleniyor. Satırlarda `data-row-id`, satır/başlık/footer'da `aria-rowindex`
  var. Kendi `dataRow` snippet'inde satır içinde `$state` tutulmamalı.
- `.claude` klasörü artık git ile takip edilmiyor.
- Simple CRUD sayfası bileşenlere taşındı (319 → ~200 satır, script ~60 satır).
- DataTable: kolonlar props'tan reaktif okunuyor; kullanıcı ayarları
  (genişlik, gizleme, freeze, kenarlık) ayrı tutuluyor. `helpers.setMainProps`
  yerine `setColumnProp`, `setFreeze`, `setBorders`, `resetLayout`.
- DataTable: başlık yüksekliği 42px; başlık sayfa zemininden ayrışıyor.
  Freeze sınırı 2px çizgi. `devTools` prop'u kaldırıldı.
- Sayfa şablonu: `Page.Header` araç çubuğu görünümü, `Page.Main.Table`
  kenarlıklı tablo kartı.
- DataTable: `width` verilmeyen kolon tipine göre varsayılan `minmax`
  genişliği alıyor (`dt.DEFAULT_COLUMN_WIDTHS`; örn. text
  `minmax(120px,1fr)`, bool `minmax(70px,0.5fr)`). Eskiden sabit 150px'ti.
- DataTable: genişletme tutamağı başlığın üzerine gelince soluk görünüyor;
  yuvarlak uçlu, üst/alt/sağdan 2px boşluklu, tutma alanı 8px.
- DataTable: `date` ve `datetime` kolonlar da `number` gibi varsayılan olarak
  sağa dayalı (`align` ile değiştirilebilir).
- DataTable: alt bar ilk veri gelene kadar iskelet gösteriyor; kayıt aralığı,
  sayfalama, kolonlar ve ayarlar birlikte geliyor, bar yüksekliği değişmiyor.
- DataTable (performans): kolon genişletme karede bir kez uygulanıyor ve
  sürükleme boyunca yalnızca grid şablonu değişiyor (hücreler yeniden
  hesaplanmıyor); genişlik bırakınca kaydediliyor. Pointer capture ile window
  dinleyicileri kaldırıldı.
- DataTable (performans): kolon yerleşimi (freeze, ofset, hizalama) kolon başına
  bir kez hesaplanıyor (`columnLayout`); hücre başına derived sayısı ~10'dan 2'ye
  indi. Satır tıklaması hücre başına dinleyici yerine grid'de tek dinleyiciyle.
- DataTable: `persist="anahtar"` prop'u ile kullanıcı ayarları (genişlik,
  gizleme, freeze, kenarlık, yoğunluk) localStorage'da saklanıyor; varsayılana
  dönünce kayıt siliniyor. Simple CRUD tablosunda açık.
- DataTable: yoğunluk seçimi (sık 40px / normal 48px / rahat 56px); ayarlar
  popup'ında ve `density` prop'u ile. Varsayılan "sık" (satır 35px → 40px).
  Başlık yüksekliği 42px → 44px (en sık satırdan yüksek kalsın diye), alt
  satır 35px → 40px.
- DataTable: sıralama ikonu başlık hizasını bozmuyor (sağa dayalı kolonda
  ikon solda, ortalıda absolute); hücre ve alt satırda `tabular-nums`.

### Düzeltildi

- Belgelerde kodla çelişen yerler (TR ve EN): dil ve tema tercihi çerezde
  (`localStorage` değil), `await getMyAccess()` sırası, CRUD örneğinde yinelenen
  `onKeyDown`, filtre türlerinde eksik `datetime`, `app-toaster` konumu (sağ üst).
- DataTable belgesi (TR ve EN): satır geri dönüşümünde pencere boyunun kaydırmadan
  bağımsız olduğu, yükseklik ya da yoğunluk değişince satırların bir kez yeniden
  kurulduğu ve genişliğin etkilemediği açıklandı.

- Üretim compose (`docker-compose-production.yml`) ortam değişkenlerini artık
  `env_file: .env.production` ile okuyor; tek kaynak bu dosya. Önceden
  `${ORIGIN}` gibi yer tutucular Coolify arayüzünden doluyordu; Coolify
  güncellemesinden sonra bunlar boş değişken olarak açıldı ve uygulama
  `Invalid ORIGIN: ''` hatasıyla başlamadı. Dosyada artık `${...}` yok,
  portlar sabit (5554, 8097).
- Kurulum migration'ları güncel değildi: snapshot şemanın gerisindeydi (temiz
  kurulum `1795740007`'de duruyordu), rollerin `order` değerleri 0–6 yazılıyordu
  (kurallar admin ≥ 30 bekliyor: developer kendi rolünü okuyamıyordu) ve Batch
  API ayarı yalnızca eski `pb_data`'daydı (toplu silme ve yapıştırma temiz
  kurulumda çalışmazdı).

- Tanıtım ve giriş sayfalarında tema düğmesi önce güneş (açık) ikonuyla
  geliyor, sayfa yüklenince aya dönüyordu: ikon durumdan çiziliyordu ve
  sunucu temayı her zaman bilemez (`system`). İki ikon da çizilir, hangisinin
  görüneceğini `<html class="dark">` seçer (boyamadan önce doğru konur).
  Test `ssr.spec.ts` (JS kapalıyken ve `system` + koyu işletim sistemi).
- SSR'da dil: sunucu (tanıtım, giriş) her zaman İngilizce çiziyordu;
  ayarlarda varsayılan dil Türkçe iken `<html lang="tr">` ama İngilizce metin
  geliyor, hidrasyonda Türkçeye dönüyordu (dil sıçraması, arama motoruna
  uyumsuz sayfa). `t()` ve `getSelectedLang()` sunucuda isteğin kendi
  verisinden (`page.data.settings.default_language`) okur; modül durumu
  sunucuda kullanılmaz. Test `app-settings.spec.ts`.
- Bildirim komutları (`updateNotificationReadStatus`, `removeNotification`,
  toplu işaretleme) PocketBase hatalarını sarmalıyor: silinmiş bildirim 404
  döner (önceden 500 "Internal Error"). Toplu işlem ortak `sendInBatches` ile.
  Test `notifications-acl.spec.ts`.
- Toast eylem düğmesi ve sayfalama düğmelerinde `type="button"` (bir formun
  içinde formu göndermesinler); ESLint `svelte/button-has-type` açık.
- Kullanıcı menüsündeki "Ayarlar" bağlantısı sayfayı baştan yüklüyordu:
  Toggler panel içindeki tıklamaları durdurduğu (`stopPropagation`) için
  SvelteKit yönlendiricisine ulaşmıyordu. Bağlantı tıklamaları artık
  durdurulmaz (tüm Toggler'lar). Test `user-menu.spec.ts`.
- Bildirim saatleri tarayıcının değil uygulamanın saat diliminde
  (`config.timezone`), uygulamanın diğer tarihleri gibi. Test
  `notifications-acl.spec.ts` (tarayıcı New York'ta).
- `Relation`: `class` prop'u yok sayılıyordu; artık liste kabına uygulanır
  (`File` gibi). `no-unused-vars` açılınca bulundu.
- Tablo: tarih-saat hücresinden kopyalanan değer (Ctrl+C) yine tarih-saat
  hücresine yapıştırılınca "geçersiz değer" çıkıyordu. Kopyalama PocketBase
  biçimini (UTC, `Z`) verir; yapıştırma yalnızca dilimsiz duvar saatini
  tanıyordu. Saat dilimli metin artık kesin an olarak alınır (takvim ve saat
  parçaları denetlenir: 31.02 3 Mart'a kaymaz).
- Tablo: geçersiz tarih (31.02.2026) boş olarak kaydediliyordu. Tarayıcının
  tarih alanı geçersiz ya da eksik tarihte değeri boş verir; bu artık "sil"
  sayılmaz (`validity.badInput`): "Geçersiz değer" gösterilir, editör açık
  kalır. Yapıştırmada tarih doğrulanır (takvimde olmayan gün ya da tanınmayan
  metin yapıştırılamaz, bildirilir); değer `YYYY-MM-DD` olarak gönderilir.
- Tablo: hücre düzenleyip Esc / Enter ile çıktıktan sonra tıklamadan Ctrl+V
  çalışmıyordu (Chrome yapıştırmayı metin seçiminin kaldığı hücreye gönderiyor,
  tablo yalnızca grid'in kendisinden gelen olayı alıyordu).
- Tablo: tarih hücresinde yazmaya başlayınca ilk karakter kayboluyordu ("21"
  yazınca gün 01). Tarihte editör tuşun içinde hemen çizilip odaklanır ve tuş
  tarayıcının tarih alanına bırakılır; iki karakter de alınır (ay, yıl ve saat
  korunur).
- Tablo: düzenlemeye girince hücredeki metin 1 px aşağı kayıyordu (editör
  satır çizgisini de kapladığı için ortası yarım piksel aşağıdaydı). Editöre
  çizgi kalınlığı kadar iç boşluk eklendi; metin yerinden oynamaz.
- Tablo: hücre düzenlemeye girince çerçevenin alt kenarı kalınlaşıyordu.
  Editör hücrenin satır çizgisinin üstünde bitiyor, kendi çerçevesi hücre
  çerçevesiyle 1 px kayık üst üste biniyordu. Editör artık hücrenin çizgileri
  dahil tüm kutusunu kaplar (`--_dt-row-line-w`, `--_dt-col-line-w`); çerçeve
  düzenlemede yerinden oynamaz.
- Tablo: veriden ↑ ile kolon başlığına çıkınca aktif hücrenin çerçevesi
  vurgu renginde kalıyordu (başlık da tablonun içinde olduğu için tablo hâlâ
  odakta sayılıyordu). İmleç klavyeyle başlıktayken çerçeve gizlenir, veriye
  dönünce geri gelir.
- Modül rayında etiketlerin alt kuyrukları (g, y, p) kesiliyordu: satır
  yüksekliği 10 px yazı için çok dardı (leading-tight → leading-normal).
- Menüde arama (Ctrl+K): Tab odağı pencerenin dışına, tarayıcıya atıyordu.
  Artık Tab / Shift+Tab sonraki / önceki sonuca geçer (↑ ↓ gibi), odak arama
  kutusunda kalır; Esc kapatır. Alt bilgide Tab ipucu.

- Tema değişiminde parlama: renk, zemin ve kenarlık için CSS geçişleri
  (`transition-colors`; ağaç aç/kapat düğmesi, tablo kolon boyutlandırıcısı,
  split-pane bölücüsü) kaldırıldı. Tema değişince renkler eski renkten yenisine
  kayıyor, düğmeler ve kartlar bir an parlıyordu. Hover rengi artık anında;
  bölücünün hover gecikmesi korunur (geçiş yalnızca hover'a girerken, renk
  `0s`).

- Toast animasyonu: yeni toast gelince açık olanlar geri sıçrayıp yeniden
  çıkıyormuş gibi görünüyordu. Giriş `slide` ile `animate:flip` aynı kaymayı
  iki kez uyguluyordu (alttaki toaster'da eski toast önce ~70 px aşağı inip
  sonra yukarı çıkıyordu). Giriş artık `fly` (çıkışla aynı yönde): yeni toast
  hemen tam yüksekliğinde yer alır, diğerlerini `flip` tek düz hareketle
  kaydırır.

- Tooltip: kullanımdan kalkan `position-visibility: anchors-visible` yerine
  `anchor-visible` (Chrome konsol uyarısı).

- İlk yüklemede "Sayfa ara" düğmesi, Ctrl+K ve mobil menü düğmesi bazen hiçbir
  şey yapmıyordu: async modda sayfanın beklediği sorgu (ör. panoda `getUser`)
  bitene kadar efektler ertelenir; pencereler bileşen örneğinin yöntemiyle
  (`bind:this` → `open()`) açıldığından örnek henüz atanmamışken tıklama
  kayboluyordu. Komut paleti ve mobil menü artık durumla açılır (`bind:open`);
  erken tıklama veriler gelince pencereyi açar. Tam test koşusunda ara sıra 30
  sn zaman aşımına uğrayan `acl-ui` ve `menu-search` testlerinin kökü buydu.
  Test: `menu-search.spec.ts` (sorgu geciktirilerek).

- Tooltip nesne biçiminde verilince (`tooltip({ text, position })`) tıklamada
  kapanmıyordu: `hideOnClick` varsayılanı yalnızca metin biçiminde
  uygulanıyordu.

- Toggler dışarıdan kontrol: dışarıdaki bir düğme paneli açmak/kapatmak için
  bastığında tarayıcı paneli önce "dışarı tıklama" olarak kapatıyordu; "Aç"
  aç/kapat gibi, "Aç/kapat" yalnızca açar gibi davranıyordu. `open()`/`close()`
  gerçek durumu panelden okur; dış düğmeler için `controlAttr('show' | 'hide' |
'toggle')` (yerel `popovertarget`; bu düğmeye basmak paneli kapatmaz).
  Test: `developments.spec.ts`.
- Ayarlar testleri yarıda kesilince ayarlar eski değerine dönmüyordu: başlangıç
  değerleri `afterAll`'da API ile geri yazılır.

- `datatable.spec.ts` Ctrl+V testi tam koşuda ara sıra düşüyordu: varsayılan
  sıralama (-sayı) yapıştırmadan sonra satırların yerini değiştirebiliyordu;
  kontroller satır sırasından bağımsız.

- Koyu temada `color-scheme` açık kalıyordu (alpha.237'de `:root { color-scheme:
light }` `.dark`'tan sonra yükleniyordu): native tarih seçici açık, `<dialog>`
  ve popover metni siyahtı (drawer başlığı, bildirim listesi ve detayı, ilişki
  seçici, dosya girdisi koyu temada okunmuyordu). Kural `s04`'e taşındı;
  `<dialog>` ve popover metni tema renginde. Test: `theme.spec.ts`.

- Tema Tailwind'in varsayılan renklerini sıfırladığı için tanımsız kalan
  sınıflar (`text-white`, `bg-white`, `bg-gray-500`, `bg-blue-500`) geliştirme
  sayfalarında tema renkleriyle değiştirildi.

- Koyu temada `color-scheme: light dark` sistem renklerini (Canvas, kaydırma
  çubuğu, form denetimleri) uygulamanın teması yerine işletim sisteminin
  temasına bağlıyordu; artık açık temada `light`, koyu temada `dark`.
- Yetki matrisinde hücre değiştirilince ekranda ara sıra eski değer kalıyordu
  (tam test suite'inde neredeyse her çalıştırmada, tek başına hiç).
  `setPermissions` matrisi ve `getMyAccess`'i aynı yanıtta tazeler;
  `$derived(await getMyAccess())` her tazelemede async iş başlattığı için aynı
  yanıtla gelen tablo güncellemesi sıra karışınca kayboluyordu. Yerleşim, üst
  çubuk, Simple CRUD, uygulama ayarları ve Kaynaklar `getMyAccess`'i ilk
  yüklemede bir kez bekler, sonra `.current` ile senkron okur.
- Kaynaklar ekranı: var olan her adres "Bu adreste bir sayfa yok" ile
  reddediliyordu (tabloda bildirim, drawer'da alan hatası).
  `import.meta.glob` kalıbındaki `(app)` parantezleri glob sözdizimi sayıldığı
  için hiçbir sayfa bulunmuyordu; tüm sayfalar alınıp `(app)` altındakiler
  süzülür. Test var olan bir adresin kabulünü de dener.
- DataTable: tablo verisi `$state.raw` (önceden derin `$state`). Her atamada
  satırlar yeni proxy'lerle sarılıyordu; değişmeyen satır her tazelemede yeniden
  kuruluyor ve Svelte `state_proxy_equality_mismatch` uyarısı veriyordu
  (görünen satır başına).
- Testler: paralel çalışan yetki testleri birbirinin kolon sırasını
  kaydırmasın (test işlemi en sona eklenir); `acl-data` yönetici-yalnız işlem
  istisnaları tek listede.
- Yetki ekranında toplu kayıt: paralel tekil `create` istekleri PocketBase JS
  SDK'sının otomatik iptaline takılıyordu (yalnızca sonuncusu kaydediliyordu);
  batch API'ye geçildi. Aynı hücre art arda değişince istekler ters sırada
  varıp eski değeri bırakabiliyordu; kayıtlar sıraya alındı.
- Testler: `acl-admin` kolonları başlık adından bulur (işlem listesi
  değişebilir); `acl-data`'daki "demo yazamaz" denemesi yazabilirse kaydı siler.
- Şablonlardaki `boundary` (`Page`, `Page.Main.Panel`,
  `DrawerFormContent.Content`…) artık ortak `Boundary` bileşenini kullanır:
  içerideki bir await hata verirse (ör. 403, silinmiş kayıt) hata yalnızca o
  alanda "Tekrar dene" ile gösterilir; sayfa kök hata sayfasına düşmez.
- `buildTree` dönüş tipi ikonu olmayan kayıtlarda `{}` oluyordu (ağaç
  `pruneTree`'ye verilemiyordu); başlık ve ikon tipleri parametre.
- Kayıt seçici araması Türkçe terimi normalize etmiyordu ("WİNDOWS" sonuç
  vermiyordu); terim `search_label` ile aynı biçime getiriliyor. Üç yapay
  `sleep(300)` beklemesi kaldırıldı.
- Split pane: sürükleme bitince pointer capture bırakılmıyordu (yeniden
  alınıyordu).
- Number: yazarken metin ara sıra siliniyordu ('12.5' → 5 ya da 125).
  Svelte'in `bind:value` işleyicisi async modda geç çalışıp eski değeri
  input'a yazıyordu; değer artık `oninput` ile elle yönetiliyor.
- DataTable: tarih-saat Türkçe'de günü tek haneli gösteriyordu
  (`2.09.2026 02:00`). Gün, ay, saat ve dakika her dilde iki haneli
  (`02.09.2026 02:00`).
- `formInput.Number`: geçersiz metin (`1-2`, `5--`) tarayıcıda boş değer
  verdiği için forma sessizce 0 gidiyordu. Gönderilen değer gizli input'tan:
  geçersizse `NaN` → "Lütfen geçerli bir sayı girin." (yazarken ve gönderirken).
- `input.Number`: nokta → yerel ayraç dönüşümü önce engelleyip sonra
  ekliyordu; ekleme (`execCommand`) başarısız olunca ayraç kayboluyordu
  (`12.5` → 125). Artık yalnızca ekleme başarılıysa engelleniyor.
- FilterBar: panelde Enter arıyor ama paneli kapatmıyordu (odak "Filtreler"
  düğmesine dönünce aynı Enter düğmeye basıp paneli yeniden açıyordu).
- Tarih-saat formda UTC duvar saati olarak tutuluyordu (02:00 → `02:00Z`),
  tablo ise yerel saate çevirip 05:00 gösteriyordu; hücre düzenleme de
  tarayıcı saat dilimini kullanıyordu. Hepsi uygulama saat diliminde.
- Tarih (date) tabloda tarayıcı saat dilimiyle biçimleniyordu; UTC'nin
  gerisindeki bölgelerde bir gün önce görünürdü. Artık her yerde aynı gün.
- `input.Relation`: dışarıdan atanan değerin etiketleri yüklenmiyordu ("veri
  yok"); yalnızca önbellekte olmayan id'ler sunucudan okunuyor, bulunamayanlar
  tekrar sorulmuyor.
- `input.Select`: formda adını alan etiketinden alıyor (düğme kendine
  `aria-labelledby` veriyordu, ekran okuyucu seçili değeri okuyordu).
- `input.Button`: `iconOnly` düğmede `label` ad ve ipucu olarak kullanılıyor;
  çekmece ve bildirim kapat düğmelerine ad verildi. `dt.ActionButton` adlı.
- Relation seçici: arama kutusu etiketli, seçilenlerdeki ✕ düğmeleri adlı.
- `input.File`: arka arkaya iki hatada ilk zamanlayıcı ikinci mesajı erken
  siliyordu; hata mesajı `role="alert"`. Alan hataları `role="status"`, form
  hataları `role="alert"` ile duyuruluyor.
- `datatable.spec.ts` Ctrl+V testi satır sırasına bağlı değil (varsayılan
  sıralama tazelemede satırların yerini değiştirebiliyordu).
- `relations.remote.ts` (kayıt seçici): filtre enjeksiyonu kapatıldı. Arama
  ve id değerleri filtre metnine yazılıyordu (`search_label ~ "…"`); tırnakla
  filtreden çıkılabiliyordu (örn. `" || id != "` tüm kayıtları döndürüyordu).
  Değerler artık `pb.filter` yer tutucularıyla gidiyor. Koleksiyonlar yalnızca
  ilişki hedefleriyle sınırlandı (önceden `sys_users`, `sys_settings`,
  `acl_roles` dahil `_` ile başlamayan her koleksiyon açıktı); `ids` en fazla
  100, id ve arama uzunluğu sınırlı. Kullanılmayan `getRelationView` uç
  noktası kaldırıldı. e2e testi eklendi (`relation.spec.ts`).
- Simple CRUD `getOne`: istemci `options.expand` / `options.fields`
  göndererek ilişkili koleksiyonları açabiliyordu; şema artık yalnızca `id`
  (boş olamaz) ve `timestamp` kabul ediyor.
- Simple CRUD `getList`: istemci `options.expand` / `options.fields`
  göndererek ilişkili koleksiyonları açabiliyordu; liste şeması artık yalnızca
  sayfa, sayfa boyutu (≤ 1000), sıralama ve filtre kabul ediyor.
- Hücre düzenlemede satır kuralı (`editable(row)`) sunucuda da denetleniyor
  (`TABLE.canEdit`; kuralı olan alanlarda kayıt okunur, 403).
- `tooltip`: eleman DOM'dan kalkarken tooltip'i açıksa gizleniyor (ekranda
  takılı kalabiliyordu).
- e2e: `createRecord` çekmecenin kapanmasını da bekliyor (kapanma animasyonu
  sırasında sayfa inert olduğu için arama kutusuna yazılan metin kayboluyordu).
- DataTable: satır silinince, silinen kaydın yuvasına geçen sonraki kaydın
  butonunda odak kalmıyor; odak grid'e dönüyor (yanlış kaydı silme riski).
- DataTable: arama ve "sayfa başına" değişince 1. sayfaya dönülmüyordu.
- DataTable: `requestAnimationFrame` döngüsü boştayken de sürekli çalışıyordu.
- DataTable: `align` ayarları uygulanmıyordu; koyu temada freeze gölgesi
  ve mesaj kartı görünmüyordu; Pagination sabit renkler kullanıyordu.
- View drawer'ında uzun liste/dosya değerleri yatay scroll oluşturuyordu.
- DataTable: freeze ofseti `minmax(...)` genişlikli kolonlarda yanlıştı
  (150px varsayıyordu). Artık başlık hücreleri `ResizeObserver` ile ölçülüyor.
- DataTable (sanal kaydırma): veri azalınca (örn. son sayfa) aralık hesabı
  ilk satırlara dönüp boş alan gösterebiliyordu. Görünen aralık artık
  `$derived`; veri değişince ek `tick` zinciri olmadan yeniden hesaplanıyor.
- DataTable: sayfa/sıralama/arama değişince tablo en üste kaydırılıyor;
  aynı sorgunun tazelenmesinde (silme sonrası vb.) konum korunuyor.
- DataTable: daralan kolonda footer metni üç noktayla kısalmıyordu (flex
  kutusundaki çıplak metne `text-overflow` uygulanmaz; metin kendi kutusunda).
- DataTable: alt bardaki aralık özeti daralınca üç noktayla kısalmıyor ve
  "N seçili" bilgisinin altına giriyordu. Özet blok kutu oldu (`…` çıkar) ve
  seçim bilgisinden sonraya alındı; tam metin `title`'da.
- DataTable: ortalı ve sıralanabilir başlık (örn. bool) daralınca hücre 64px'in
  altına inmiyor, kolonun dışına taşıyor ve genişletme tutamağı görünmez
  oluyordu. İkon boşluğu hücreden içeriğe alındı; dar hücrede CSS container
  query ile boşluk kalkar, ikon metnin yanına geçer.
- DataTable: genişletirken 50px'in altına inilince kolon son değerde
  takılı kalıyordu; artık 50px'e sabitleniyor.
- DataTable: sayfalama butonlarına art arda tıklayınca her tıklama ayrı istek
  atıyordu (öncekiler iptal edilmeden). İstek sürerken sayfalama, "sayfa
  başına" ve sıralama kilitleniyor; `ListState.paginate`/`setSort` da istek
  bitmeden yeni istek başlatmıyor.
- Simple CRUD: "Ara" butonu istek sürerken de kullanılabiliyor; "Yenile"
  butonu istek sürerken devre dışı.
- Simple CRUD: düzenleme drawer'ı tek tıklama yerine çift tıklama ya da Enter
  ile açılıyor (tek tıklama hücreyi seçer).
- Toggler: kapsayıcının `container` sınıfı Tailwind'in `.container`
  (`width: 100%`) sınıfıyla çakışıyordu; DataTable alt barında "sayfa başına",
  "Kolonlar" ve ayarlar butonları sağa dayanmıyor, aralarında boşluk
  oluşuyordu. Sınıf `slc-toggler` oldu. Kapsayıcı artık tetikleyici kadar
  geniş; tam genişlik için `--container-width="100%"` (Select bunu kullanıyor,
  açılır liste yine kutuyla aynı genişlikte).

### Kaldırıldı

- Grapes modülü, boş "Oluştur, Oku, Güncelle, Sil" sayfası ve "Ortak
  Özellikler" demosu (`menu.grapes.*` çevirileri dahil).

- Simple CRUD: geçici test verisi butonları ("+10.000 test", "Testleri sil")
  ve `seedRecords` / `deleteSeedRecords` komutları.
- `pb.ts`: `beforeSend` içinde yorum satırına alınmış eski realtime
  (`/api/realtime`) istisnası ve açıklaması silindi.

## [alpha.157] – 2026-11-17

### Değişti

- Svelte, Tailwind CSS, ESLint ve TypeScript geliştirme bağımlılıkları
  güncellendi.
- `pocketbase-types.ts` tip tanımları yeniden üretildi.
- PocketBase geliştirme Docker yapılandırması (`docker-compose.yml`,
  `Dockerfile`, `Dockerfile.pb`) güncellendi.
- `pb.ts`: `beforeSend` içindeki realtime istisnası devre dışı bırakıldı.
  Abonelik isteği artık SSE bağlantısıyla aynı başlıklarla gidiyor. Böylece
  Cloudflare arkasında PocketBase'in "Invalid realtime client." hatası
  önleniyor.

### Eklendi

- Svelte MCP sunucusu için `.mcp.json` yapılandırması.

### Kaldırıldı

- `demo_crud` koleksiyonu için biriken ara migration dosyaları temizlendi.

## [alpha.156] – 2026-11-11

### Eklendi

- **i18n:** Arayüzün geri kalanı çevrildi: Select, Relation (seçim diyaloğu
  dahil), File, onay diyaloğu, datatable, sayfalama, şablonlar (yükleniyor /
  içerik yok), boundary, bildirimler (tarihler dile göre biçimleniyor),
  toast'lar, tema değiştirici, kenar menüsü, hata sayfası ve CRUD sayfası.
  69 yeni tr/en anahtarı eklendi.
- **Formlar:** Kaydedilmemiş değişiklik koruması. `Form` içinde
  `beforeNavigate` kullanılıyor:
  - Uygulama içi geçişte onay soruluyor.
  - Sayfa yenilenir veya kapatılırsa tarayıcının kendi uyarısı çıkıyor.
  - Aynı sayfadaki hash değişiklikleri atlanıyor.
- **Formlar:** Formu temiz duruma getirmek için `markClean()` eklendi.

### Değişti

- **i18n:** Prop varsayılanları render anında çözülüyor (`yes ?? t(...)`),
  böylece dil değişince güncelleniyor.
- **Sunucu:** Kullanıcıya gösterilen hatalar çeviri anahtarı (`error_*`) olarak
  dönüyor ve istemcide çevriliyor. Beklenmeyen hataların ayrıntısı yalnızca
  sunucu loguna yazılıyor.
- **Şemalar:** Biçim hata mesajları çeviri anahtarı (`err_invalid_*`) oldu.
  E-posta/URL için en fazla uzunluk builder'a taşındı (`max`, varsayılan 255,
  `maxlength` niteliği).
- **Şemalar:** Textarea artık `\p{M}` ve `\p{Cf}` karakterlerine izin veriyor
  (varyasyon seçicileri, ZWJ emojiler, birleşik işaretler).
- **Şemalar:** Hidden input mesajları anahtar olarak tanımlandı, metadata
  eklendi.
- **Drawer:** Kapatma düğmeleri `onBeforeClose` üzerinden geçiyor. Zorla
  kapatma kaldırıldı.

### Düzeltildi

- **Formlar:** `isChanged` yalnızca takip edilen alanları karşılaştırıyor.
  File gölge alanları artık "değişti" durumunu yanlış tetiklemiyor.
- **Date:** Girdi ISO (`T`) olarak ayrıştırılıyor. Yazarken küçük yıllar
  (`0001-…`) yanlış ayrıştırılıp girdi sıfırlanıyordu.
- **Relation:** Liste `id` ile anahtarlandı ve `{#if}` dışına alındı. Böylece
  satır silinirken ve 0↔1 kayıt geçişlerinde slide animasyonu çalışıyor.

## [alpha.155] – 2026-10-27

### Eklendi

- **Şemalar:** Input builder'ları PocketBase alan seçeneklerini alıyor
  (`required`, `min`/`max`, `onlyInt`, `maxSelect`, `maxSize`, `mimeTypes`,
  `values`, `collection`, `exceptDomains`/`onlyDomains`). Tüm metadata tek bir
  `InputMeta` (`slc`) yapısında toplanıyor.
- **Formlar:** Tüm wrapper'ların ortak kullandığı `useFormField` yardımcısı:
  key, meta, required, label, çevrilmiş hata mesajları ve gölge alan hataları.
  `multiple`, `options`, `collection`, `accept`, `min`/`max`/`step` değerleri
  şema metadata'sından geliyor.
- **Formlar:** 3 katmanlı doğrulama (istemci, sunucu şeması, PocketBase):
  - `throwFormError`, PocketBase'in 400 alan hatalarını `invalid()`'e
    eşliyor.
  - `toPbPayload`, PocketBase'e gidecek gövdeyi oluşturuyor.
  - Form düzeyindeki hatalar `Form` içinde gösteriliyor.
- **CRUD (simple):** `createForm` ve `deleteRecord` eklendi. Input'lar ortak
  `recordInputs` snippet'inden geliyor. Her drawer `form.for()` ile kendi form
  örneğini kullanıyor.
- **i18n:** Doğrulama mesajları çeviri anahtarı (`err_*`). Parametreler
  metadata'dan dolduruluyor. `t()` artık bir yedek (fallback) değer alıyor.
- **Dokümantasyon:** `docs/d00_core.md` (temel kavramlar) ve README'ye giriş
  bölümü.

### Değişti

- **Number:** 12 ayrı builder tek builder'da birleştirildi.
- **Select/Relation/File:** `v.fallback` yerine `v.optional` kullanılıyor.
  Geçersiz değerler artık sessizce kaybolmuyor.
- **File:** `_Plus`/`_Minus` gölge alanları kuralları ayırıyor: sayı sınırı
  ana alanda, boyut ve MIME türü `_Plus` alanında. Kayıtlı ve yeni dosyalar
  ayrı anahtarlarla tutuluyor.

### Düzeltildi

- **File:** Tek dosyalık alanda dosya değiştirilince kayıtlı eski dosya
  silinmek üzere işaretleniyor.

## [alpha.134 – alpha.154] – 2026-10-13 / 2026-10-27

### Eklendi

- **Bildirimler:** PocketBase SSE üzerinden `query.live` ile canlı bildirim akışı.
- **Bildirimler:** Bileşen kaldırıldığında canlı bağlantılar açıkça kapatılıyor.
  Boşta kalma (idle) zaman aşımı eklendi.
- **Bildirimler:** Canlı akışın token'ı, boştaki oturum süresini uzatmadan
  taze tutuluyor.
- **Bildirimler:** Liste boyutu sınırlandı (100 kayıt). Bağlantı kurulurken
  oluşan veri boşluğu kapatıldı.
- **Bildirimler:** Header'a bildirim popover'ı eklendi ve canlı akışa bağlandı.
- **Bildirimler:** Filtreli bildirim listesi ve detay diyaloğu.
- **Bildirimler:** Kullanıcı bazında soft-delete. Toplu "okundu işaretle" ve
  toplu silme.
- **ACL:** `order` alanıyla rol hiyerarşisine dayalı erişim kuralları.
  Bildirimlere gönderen alanları eklendi.

### Değişti

- **Bildirimler:** Canlı bağlantı yönetimi sadeleştirildi, heartbeat kaldırıldı.
- **Bildirimler:** Akış tek ve sıralı bir liste olarak yayınlanıyor. Remote
  fonksiyonlar son haline getirildi.
- **Input'lar:** Dosya ve relation listelerinin görünümü yenilendi.

### Düzeltildi

- **Input'lar:** Wrapper callback'leri düzeltildi.

## [alpha.125 – alpha.133] – 2026-10-05 / 2026-10-08

### Değişti

- **Relation:** Bileşen `relation/` klasörüne taşındı.
- **Relation:** Seçim diyaloğunun görünümü yenilendi.
- **Relation:** Seçilen kayıtlar için yatay scroll algılama eklendi. Diyalog
  düzeni elden geçirildi.

## [alpha.110 – alpha.124] – 2026-09-15 / 2026-09-30

### Eklendi

- `SelectPopover` bileşeni eklendi (alpha.110). Bileşen daha sonra `Select`
  ile birleştirildi.
- Form input bileşenlerine yeni prop'lar ve stiller eklendi.

### Değişti

- `Select` ve `Toggler` bileşenleri birkaç adımda yeniden düzenlendi.
- `Relation` bileşeni yeniden düzenlendi.
- `package.json` güncellendi.

### Kaldırıldı

- `SelectPopover` bileşeni kaldırıldı. İşlevi `Select` bileşenine aktarıldı.
- `.vscode` ve `.agents` klasörleri artık git ile takip edilmiyor.

## [alpha.102 – alpha.109] – 2026-09-02 / 2026-09-15

### Değişti

- **SvelteKit 3** ve **TypeScript 6** sürümlerine geçildi (alpha.105).
- Depo dosyaları güncellendi.

## [alpha.82 – alpha.101] – 2026-08-06 / 2026-08-11

### Eklendi

- `TogglerPopover` bileşeni ve tanıtım (showcase) sayfası.
- Remote functions demo sayfasında işaretçi türü (mouse, dokunma, klavye)
  izleniyor ve gösteriliyor.
- `Toggler` bileşenine `class` desteği eklendi.

### Değişti

- Popover'da `overflow: clip` kaldırıldı, yerine container stili kullanıldı.
- Popover olay yönetimi ve aç/kapa mantığı iyileştirildi.
- Demo sayfasının stilleri CSS değişkenlerine taşındı.
- Toggler popover bileşenlerine tutarlı stil uygulandı.

### Düzeltildi

- Aç/kapa davranışı farklı işaretçi türlerinde tutarlı çalışıyor.
- Klavyeyle tetiklenen tıklamalarda `pointerType` değeri `keyboard` oluyor.

### Kaldırıldı

- Global scrollbar CSS kuralları kaldırıldı.

## [Başlangıç] – 2026-07-06 / 2026-07-28

### Değişti

- Node ve `@types/node` v24'e yükseltildi. PocketBase container'ının adı
  değiştirildi.
- Route'lar route group'larla yeniden düzenlendi. PocketBase migration
  şemaları güncellendi.
- CRUD grid durum yönetimi zaman damgalarıyla yeniden yazıldı. Oturum açmamış
  kullanıcılar giriş sayfasına yönlendiriliyor.
- İkon adlarında düz string yerine `IconKey` tipi kullanılıyor.
- Proje bağımlılıkları güncellendi.
