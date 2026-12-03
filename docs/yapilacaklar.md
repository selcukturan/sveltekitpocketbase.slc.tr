# Yapılacaklar

Ertelenen işler ve açık konular. Bir iş yapılınca buradan silinir (geçmişi `CHANGELOG.md` ve git'te kalır). Yeni madde eklerken **neden** ertelendiğini ve **nereye** dokunulacağını yazın.

## Denetim (2026-12-03)

Dış denetim raporu kodla karşılaştırıldı; doğrulanan bulgular aşamalara ayrıldı. Her aşama ayrı sürüm + CHANGELOG + test.

- **Bilinçli karar — PocketBase portu üretimde açık:** demo için böyle kalır. Yönetim paneli Cloudflare Access ile korunur (kayıtlı e-postaya kod). Uygulama PocketBase'e iç ağdan (`s_pocketbase`) bağlanır; tarayıcı PocketBase'e gitmez (dosyalar `/app-logo` gibi sunucu üzerinden).
- **Aşama 1 — üretim güvenliği:** ~~bildirim uçlarında yetki + `pendingCloses` sınırı, bakım modu remote uçlarında, `throwError` genel hata mesajı, girişte 400, Docker `USER node`~~ (alpha.285).
- **Aşama 2 — araçlar çalışsın** (`npm run lint` hatasız):
  - `prettier --write` (13 dosya); [selection.svelte.ts](../src/lib/components/ui/datatable/state/selection.svelte.ts) `[...new Set(ids)]` → `[...idSet(ids)]`.
  - `eslint .` PocketBase JS dosyalarında çöküyor (`svelte/no-inner-declarations`, `isStrict`): `eslint.config.js`'te bu dosyalar için `svelte/*` kuralları kapatılır.
  - İsteğe bağlı, ayrı commit: `eslint-plugin-neverthrow` etkinleştirme, `no-unused-vars` açma (yeni uyarılar çıkar).
- **Aşama 3 — davranış:**
  - `hooks.server.ts`: `set-cookie` her yanıtta (oturumsuz istek, `/app-logo` gibi önbelleklenen yanıt dahil); yalnızca oturum değiştiğinde/yenilendiğinde gönderilsin.
  - Bildirim tarihleri (`notifications.svelte.ts`, `Intl.DateTimeFormat`) `timeZone: config.timezone` kullanmıyor.
  - `localization.svelte.ts`: localStorage try/catch yok (`global.svelte.ts` gibi); dil değişince `document.documentElement.lang` güncellenmiyor.
  - Basit CRUD (`grapes/crud/simple/page.remote.ts`): `deleteRecords` / `updateCells` `Promise.all` ile N istek; Batch API'ye geçsin. `sleep(300)` yükleme durumunu göstermek için kasıtlı: kalır, yanına yorum.
- **Aşama 4 — temizlik:**
  - Debug `console.log`: `hooks.server.ts`, `(login)/+layout.server.ts`.
  - `pb.ts`: sunucuda `LocalAuthStore` yerine `BaseAuthStore`; kullanılmayan `CustomAuthStore.error()`.
  - ACL remote dosyalarında tekrar eden `read`, `pb()`, `BATCH_SIZE`, `sendBatch` ortak modüle (`src/lib/server/pb-helpers.ts`).
  - `acl/resources/page.remote.ts` `depth()`: döngü koruması (derinlik sınırı, `access.ts` `resourceTrail` gibi).
  - `package.json` sürümü (`0.1.1`) `config.ts` ile hizalansın; bu dosyadaki eski "Toast ve tooltip" kopya bloğu silinsin.
- **Ertelenen:** tanıtım sayfası (`/`) için SSR (kökte `ssr = false` tasarım kararı; SEO gerekirse); `.env.*` yerine `.env.example` (dosyalarda sır yok, kural: sır yazılmaz).

## Yetki

### Bildirimlerde "Tümünü kaldır": kim, hangi yetkiyle, nasıl

- **Soru:** paneldeki "Tümünü kaldır" (`removeAllNotifications`) şu an her kullanıcıda var ve görünür bildirimlerin hepsini o kullanıcı için gizler (`remove_by+`; kayıt silinmez). Kim kullanabilmeli, hangi yetkiyle, nasıl çalışmalı?
- **Düşünülecekler:** ayrı bir işlem mi olmalı (ör. `app.notifications` → `delete`), yoksa herkesin kendi listesini temizlemesi doğal mı; onay penceresi (`confirm`, `danger`) gerekli mi; geri alma ("Kaldırılanlar" görünümü ya da birkaç saniyelik "Geri al" toast'u); herkese giden duyuruları (to boş) yönetici gerçekten silebilmeli mi (kayıt silme, PocketBase `deleteRule`); okunmamışlar da kaldırılsın mı.
- **Nereye dokunulur:** `src/lib/remotes/notifications.remote.ts` (`removeAllNotifications`, `requirePermission`), `Notifications.svelte` (düğme görünürlüğü `can()` ile), `sys_notification` kuralları, yetki migration'ı (yeni işlem gerekirse).

### İzin değişikliklerinin açık oturumlara yansıması (Aşama 4c)

- **Durum:** güvenlik günceldir (`requirePermission` her istekte okur); yalnızca arayüz (menü, düğmeler, sayfa koruması) sayfa yenilenene kadar eski izinle çizilir.
- **Plan (2026-11-28'de konuşuldu, ertelendi):**
  - Sunucu: `accessChanges` canlı sorgusu (`query.live`), kullanıcının kendi PocketBase oturumuyla `acl_permissions`, `acl_resources`, `acl_actions`, `acl_roles` ve kendi `sys_users` kaydına abone. PocketBase olayları okuma kurallarına göre süzer: normal kullanıcıya yalnızca kendi, rollerinin ve Herkes satırları gelir. Olaylar ~300 ms biriktirilip tek sinyal.
  - İstemci: `app-layout`'ta tek dinleyici; sinyalde `getMyAccess().refresh()` (senkron `.current` okunduğu için güvenli). Ek olarak sekme odaklanınca bir kez tazele.
  - Bildirim akışının kuralları: bileşen kapanınca akışı kapat, 240 sn'de yeniden bağlan, arka plan çağrısını oturum yenileme istisnasına ekle (`authRefresh.ts`).
  - Bulunulan sayfanın erişimi kalkarsa hemen 403 görünümü + "Yetkileriniz güncellendi" bildirimi.
  - Sınır: normal kullanıcı rolleri okuyamadığı için rolün pasif yapılması canlı gelmez (odaklanmada yakalanır).
  - Test: iki tarayıcı oturumu; superuser hedefe engel yazar, hedefin açık sayfasında yenilemeden menü bağlantısı kaybolur ve sayfa 403 olur.

### Toast ve tooltip (inceleme 2026-11-29)

- ~~**1. Tooltip: erişilebilirlik ve konum**~~ (alpha.255): klavye odağı (`:focus-visible`) ve Esc, `role="tooltip"` + `aria-describedby` (metin addan farklıysa), CSS anchor positioning + `position-try-fallbacks` + `position-visibility`, Popover API ile üst katman, dokunuşta açılmaz, 400 ms gecikme ve ısınma; nesne biçiminde de `hideOnClick` varsayılanı. Test: `tooltip.spec.ts` (7).
- ~~**2. Toast: erişilebilirlik ve kararlılık**~~ (alpha.256): sayfada hep duran iki gizli canlı bölge (`polite`, hatalar `assertive`), görünür toast'lar duyuru yapmaz; aynı `id` gelirse yerinde güncellenir (`add` id döndürür); süre fare, klavye odağı ve sekme arka plandayken durur; eylem düğmeli toast kendiliğinden kapanmaz (süre verilmedikçe); varsayılan süreler 4/6/8 sn; `prefers-reduced-motion`; hata toast'undaki "Kapat" eylemi ve `<h3>` kalktı. Testlerde toast metni `helpers/toast.ts` ile aranır (metin gizli canlı bölgede de var). Test: `toast.spec.ts`.
- ~~**3. Toast: API**~~ (alpha.257): `update(id, patch)`, `promise(p, { loading, success, error })`; en fazla 3 görünür (`max` seçeneği), fazlası kuyrukta; id'siz aynı mesaj birleşir (`×n` rozeti); süre metin uzunluğuna göre (tür süresinin altına inmez, en fazla 15 sn). Test: `toast.spec.ts`.
- **4. Toast: katman ve konum:** ~~üst katman~~ (alpha.258): kap `popover="manual"`, her yeni toast'ta yeniden açılır; modal diyalog açıkken sarmalayıcı en son açılan diyaloğun içine taşınır (dışı inert olurdu: düğmeler tıklanmaz, duyuru okunmaz), kapanınca yerine döner (`toast/top-layer.ts`). Drawer'ın kendi toaster'ı korundu (drawer'a özgü, kapanınca temizlenir). Kalan (isteğe bağlı): varsayılan konum form düğmelerini örtmesin (sağ alttaki toast "Güncelle"yi örtüyordu).
- **Kontrol:** her aşamada iki temada görsel kontrol; testler: tooltip klavye/Esc/drawer içinde, toast aynı id ile güncelleme, duraklatma, en fazla görünür.

### Diğer

- **`getAcl()` önbelleği yok:** her korunan remote çağrısında PocketBase'e 4 okuma. Gerekirse kısa süreli (ör. 30 sn) kullanıcı bazlı önbellek; yetki ekranındaki yazma önbelleği temizler.
- **İzin değişikliği açık oturumlara yansımıyor:** menü ve düğmeler sayfa yenilenene kadar eski kalır (sunucu kontrolü günceldir). Yol haritasında Aşama 4.

## Form ve girdiler

- **Form `markClean` effect'i:** kayıttan sonra formu temiz duruma döndüren `$effect` (`Form.svelte`) yerine bir `onsave` olayı. Bugünkü kullanım sorun çıkarmıyor; bekleniyor.
- **Geçersiz sayılar için filtre:** sayı girdisinde geçersiz metnin filtrede nasıl ele alınacağı.
- **Tarih (`date`) için öğlen UTC:** takvim günü gece yarısı UTC saklanıyor; saat dilimi kaymalarına karşı öğlen UTC seçeneği.
- **`getSingleRelationSelectedList` kaldırılması** (ilişki girdisi).

## DataTable

- **Ara sıra kırılan test (yük altında):** `form-inputs.spec.ts` "tüm alanlar kaydedilir…": Simple CRUD'da metin filtresiyle arama yapılınca liste süzülmemiş geliyor (1 yerine 30 satır). Tam suite'te nadiren (2026-11-28'de iki kez), tek başına hiç. Filtre uygulanmadan aramanın gitmesi ya da yeni sorgunun eski sorgunun sonucunu göstermesi olabilir; incelenmeli.
- **Hücre düzenleme 2. ve 3. adımlar** (`docs/d01_datatable`).

## Veri

- **`search_label` toplu yeniden hesaplama:** hook'tan önce oluşturulmuş kayıtlarda `search_label` boş ya da eski olabilir. `demo_crud`'daki kayıtların `updated` tarihi değişmesin diye toplu güncelleme yapılmadı.

## Tasarım

### Anlamsal renkler (tema sadeleştirme)

- **Eski durum (alpha.245):** renkler üç katmanlı: `--token-*` (sabit) → `--provider-*` (koyu temada aynalanır: 50↔950) → Tailwind `bg-surface-100`. Tek sınıf iki temada çalışıyor, ama aynalama "anlamı" çevirmiyor: açık temada zeminden açık olan kart koyu temada koyu kalıyor. Bunun için yamalar birikti: koyu tema surface 50–400 elle (`s05`), 12 `dark:` varyantı, 8 `.dark` kuralı (`.slc-card`, `.slc-table-card`, rozet, hover'lar), ara değişkenler (`--slc-system-bg-surface`, `--slc-input-bg`). Yeni bileşende "hangi numara, koyuda ne olur" kararı gerekiyor.
- **Hedef mimari (2026-11-29'da kararlaştırıldı):** palet (`--palette-*`, s03, sabit, aynalanmaz) → anlamsal (`s04_semantic.css`, her değişken `light-dark(açık, koyu)` ile tek satır) → bileşen (yalnızca gerekirse, ör. `--dt-*`). `--provider-*` aynalama katmanı kalkar.
  - Teknikler: değerler `oklch()`; durum ve saydam tonlar `color-mix(in oklab, …)` (saydamla karışımda oklch ton kaydırabiliyor); hover/active/kenarlık saydam katman (her zeminde çalışır); hex yalnızca `<meta theme-color>`. Anlamsal değişkenler `@property` ile kaydedilmez (yerel `color-scheme` çevirmesi bozulur).
  - Adlar (Tailwind sınıfı): zemin `bg-chrome`, `bg-canvas` (içerik ve drawer), `bg-card`, `bg-overlay` (popover, diyalog, toast), `bg-input`, `bg-muted` (tablo başlığı, çip, iskelet), `bg-subtle` (hafif tonlu bant: diyalog alt çubuğu, girdi eki, liste alanı), `bg-sunken` (bölümlü düğme rayı), `bg-inverse`, `bg-backdrop`; gölge `--shadow-color`; metin `text-fg`, `text-fg-muted`, `text-fg-subtle`, `text-fg-inverse`; kenarlık `border-line`, `border-line-strong`; etkileşim `bg-hover`, `bg-active`, `bg-selected`, `outline-focus`; marka `bg-accent text-accent-fg`, `hover:bg-accent-hover`, `bg-accent-soft`, `text-accent-text`, `border-accent-line`; durumlar `danger`, `success`, `warning`, `info` aynı kalıpla (`bg-danger text-danger-fg`, `bg-danger-soft text-danger-text`, `border-danger-line`).
  - Kararlar: ana düğme parlak turuncu üstünde koyu yazı (bugünkü `.slc-btn-primary`; `Button`'daki primary-600 + beyaz yazı açık temada ~3:1, AA altında); secondary / tertiary / quaternary Tailwind'den çıkar (`Button` niyet tabanlı olur: accent, neutral, danger, success, warning, info; grafik/kategori için palet kalır); tarayıcı tabanı `light-dark()` (Safari 17.5+, Chrome 123+, Firefox 120+).
- **Aşamalar:**

  0. ~~Kontrast testi~~ (alpha.246): `tests/e2e/color-contrast.spec.ts`, iki temada 41 çift (ana metin 7, metin 4.5, ikincil ve metin dışı 3). Tüm oranlar: `CONTRAST_REPORT=1 npx playwright test color-contrast --no-deps`.
  1. ~~Anlamsal değişkenler~~ (alpha.246): `s06_semantic.css` + `s08_theme.css` eşlemesi, değerler bugünkü çözülmüş renkler. Henüz hiçbir bileşen kullanmıyor (görünüm değişmez). Farklar: `--focus` açık temada primary-700 (eski primary-400 2:1 idi); hover/kenarlık saydam olduğu için koyu kart üstünde bugünküden bir ton belirgin.
  2. ~~Ortak parçalar~~ (alpha.247): `src/lib/components` (iskelet, girdiler, Toggler, drawer, DataTable, bildirimler, toast, onay, şablonlar) ve `s07`/`s10`/`s11` anlamsal adlarda; `.dark` kuralları ve `s06_vars.css` (`--slc-system-*`, `--slc-input-bg`) silindi. `Button` niyet tabanlı (`accent`, `neutral`, `success`, `warning`, `danger`, `info`; `primary`→`accent`, `surface`→`neutral`, `error`→`danger`), `formInput.Button type="submit"` varsayılan dolu. Bilerek farklar: gönder düğmesi dolu turuncu, açık temada odak halkası koyu turuncu, koyu temada kenarlıklar bir tık belirgin (koyu kartta önceden görünmeyen ayırıcılar görünür), metin üç düzeyde (800/900 → `fg`), ilerleme çubuğu yeşil yerine marka rengi, onay penceresi arka perdesi diğer diyaloglarla aynı. Kalan istisnalar: `Bool` topuzu (`--token-surface-50`, iki temada beyaz), `app/features.ts` pano tonları (3. aşama). Geçişte kullanılan betik mantığı: tek anlamlı sınıflar (metin, kenarlık, hover/active, durum metni/zemini) otomatik, zeminler elle.
  3. ~~Sayfalar ve demolar~~ (alpha.248): `src/routes` ve `app/features.ts` anlamsal adlarda; `dark:` varyantı kalmadı. Geliştirme → Giriş sayfasında palet görüntüleyici yeniden yazıldı: üstte anlamsal renkler (geçerli tema), altta sabit palet (`var(--token-*)`). `--accent-glow` (pano/giriş/tanıtım parıltısı) eklendi. Bilerek farklar: pano kart tonları (Kaynaklar `warning`, Bileşenler nötr), giriş sayfası girdileri koyu temada uygulamadaki girdilerle aynı, demo düğmeleri niyet renklerinde. Tek istisna: `Bool` topuzu `--token-surface-50`.
  4. ~~Temizlik~~ (alpha.249): eski sistem tamamen kalktı. `s03_theme_token`, `s04_theme_light`, `s05_theme_dark`, `s06_semantic` → `s03_palette.css` (renk adlı: orange, slate, blue, lime, amber, red, night, white, black) + `s04_semantic.css` (`color-scheme` dahil); s08'de yalnızca anlamsal eşleme; `@custom-variant dark` silindi; ham `rgb()`/hex/`srgb` karışımları palete ve `oklab`'a geçti (bayraklar ve `theme-color` meta hariç); kullanılmayan secondary/tertiary/quaternary paletten çıktı. Kurallar `tests/e2e/color-tokens.spec.ts` ile denetlenir; sistem `docs/d02_layout` "Renk sistemi" bölümünde. CSS 976 → 604 satır.
  5. Ayar: ~~`prefers-contrast: more`~~ (alpha.250: `s04_semantic.css` sonunda tek blok; ikincil metin 7:1, önemsiz metin 4.5:1, girdi/kart kenarlığı 3:1, `color-contrast.spec.ts` "yüksek kontrast" kipinde denetler). Kalanlar isteğe bağlı, ihtiyaç doğunca: `forced-colors` (yalnızca zemin rengiyle anlam taşıyan öğeler: Bool, seçili öğe, rozet), JS'siz sistem teması (`color-scheme: light dark` + üç durumlu tema düğmesi + iki `<meta theme-color media>`), değer ince ayarı, `--neutral-h`.

- **Kontrol:** her aşamada iki temada ekran görüntüsü (bilerek değiştirilmedikçe aynı), `color-contrast.spec.ts` ve `theme.spec.ts` dahil tüm testler.

### Toast ve tooltip (inceleme 2026-11-29)

- **1. Tooltip: erişilebilirlik ve konum** (sürüyor): klavye odağında göster (yalnızca `:focus-visible`), Esc ile kapat, `role="tooltip"` ve `aria-describedby` (metin erişilebilir addan farklıysa); konum CSS anchor positioning + `position-try-fallbacks` (Toggler gibi; kaydırmada yapışık, sığmazsa döner, JS hesaplaması kalkar); Popover API ile üst katman (drawer/diyalog/popover içinde de görünür); dokunuşta açılmaz; varsayılan gecikme ~400 ms, açık tooltip'ten komşuya gecikmesiz.
- **2. Toast: erişilebilirlik ve kararlılık:** kalıcı canlı bölge (hatalar ayrı, `assertive`); aynı `id` gelirse güncelle (bugün anahtarlı `each` çökerdi); süre klavye odağında ve sekme gizliyken dursun; eylem düğmeli toast kendiliğinden kapanmasın; `prefers-reduced-motion`; hata toast'undaki gereksiz "Kapat" eylemi ve başlıktaki `<h3>` kalksın.
- **3. Toast: API:** `update(id, patch)`, `promise(p, { loading, success, error })`; en fazla birkaç görünür toast (fazlası kuyrukta), aynı mesaj tekrarında sayaçla birleştirme; süre metin uzunluğuna göre (en az 4 sn).
- **4. Toast: katman ve konum (isteğe bağlı):** kap Popover API ile üst katmanda (diyalog/drawer üstünde; Drawer'ın ayrı toaster'ı kalkar); varsayılan konum form düğmelerini örtmesin (sağ alt "Güncelle"yi örtüyordu).
- **Kontrol:** her aşamada iki temada görsel kontrol; testler: tooltip klavye/Esc/drawer içinde, toast aynı id ile güncelleme, duraklatma, en fazla görünür.

### Diğer
